import mongoose from "mongoose";
import Organisation from "../../models/organisations.js";
import User from "../../models/users.js";
import Project from "../../models/projects.js";
import Task from "../../models/tasks.js";
import Comment from "../../models/comments.js";
import Notification from "../../models/notifications.js";
import Activity from "../../models/activity.js";

const MODELS = [Organisation, User, Project, Task, Comment, Notification, Activity];

function normalizeValue(val) {
    if (val instanceof mongoose.Types.ObjectId) return val.toString();
    if (val && typeof val === "object" && val._id && !Array.isArray(val) && !(val instanceof Date)) {
        return val._id.toString();
    }
    return val;
}

function getByPath(obj, path) {
    return path.split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

function matchesCondition(actual, cond) {
    if (cond instanceof RegExp) {
        return typeof actual === "string" && cond.test(actual);
    }
    if (cond && typeof cond === "object" && !Array.isArray(cond) && !(cond instanceof Date) && !(cond instanceof mongoose.Types.ObjectId)) {
        if ("$in" in cond) {
            const targets = cond.$in.map(normalizeValue);
            if (Array.isArray(actual)) {
                return actual.some((item) => targets.includes(normalizeValue(item)));
            }
            return targets.includes(normalizeValue(actual));
        }
        if ("$exists" in cond) {
            return cond.$exists ? actual !== undefined : actual === undefined;
        }
        return normalizeValue(actual) === normalizeValue(cond);
    }

    if (Array.isArray(actual)) {
        return actual.some((item) => normalizeValue(item) === normalizeValue(cond));
    }
    return normalizeValue(actual) === normalizeValue(cond);
}

function matchesFilter(docObj, filter = {}) {
    for (const [key, value] of Object.entries(filter)) {
        if (key === "$or") {
            if (!Array.isArray(value) || !value.some((sub) => matchesFilter(docObj, sub))) {
                return false;
            }
            continue;
        }
        if (key === "$and") {
            if (!Array.isArray(value) || !value.every((sub) => matchesFilter(docObj, sub))) {
                return false;
            }
            continue;
        }
        const actual = getByPath(docObj, key);
        if (!matchesCondition(actual, value)) {
            return false;
        }
    }
    return true;
}

function applySelect(obj, selectSpec) {
    if (!selectSpec || typeof selectSpec !== "string") return obj;
    const fields = selectSpec.trim().split(/\s+/);
    const out = { _id: obj._id };
    for (const field of fields) {
        if (field.startsWith("-")) continue;
        const parts = field.split(".");
        if (parts.length === 1) {
            if (obj[field] !== undefined) out[field] = obj[field];
        } else {
            let src = obj;
            let dst = out;
            for (let i = 0; i < parts.length - 1; i += 1) {
                if (!src || src[parts[i]] === undefined) {
                    src = null;
                    break;
                }
                src = src[parts[i]];
                dst[parts[i]] = dst[parts[i]] || {};
                dst = dst[parts[i]];
            }
            const last = parts[parts.length - 1];
            if (src && src[last] !== undefined) {
                dst[last] = src[last];
            }
        }
    }
    return out;
}

function makeQuery(execFn) {
    const state = {
        selectSpec: null,
        populates: [],
        sortSpec: null,
        skipCount: 0,
        limitCount: null,
    };

    const query = {
        select(spec) {
            state.selectSpec = spec;
            return query;
        },
        populate(path, select) {
            state.populates.push({ path, select });
            return query;
        },
        sort(spec) {
            state.sortSpec = spec;
            return query;
        },
        skip(n) {
            state.skipCount = n;
            return query;
        },
        limit(n) {
            state.limitCount = n;
            return query;
        },
        then(resolve, reject) {
            return Promise.resolve().then(() => execFn(state)).then(resolve, reject);
        },
        catch(reject) {
            return Promise.resolve().then(() => execFn(state)).catch(reject);
        },
    };

    return query;
}

export function createInMemoryStore() {
    const stores = new Map();
    for (const Model of MODELS) {
        stores.set(Model.modelName, new Map());
    }

    function populateDoc(Model, doc, populates) {
        if (!doc || !populates || populates.length === 0) return doc;
        const populatedMap = {};
        for (const { path, select } of populates) {
            const schemaPath = Model.schema.path(path);
            const refName =
                schemaPath?.options?.ref || schemaPath?.caster?.options?.ref || null;
            if (!refName || !stores.has(refName)) continue;
            const refStore = stores.get(refName);
            const val = doc[path];
            if (Array.isArray(val)) {
                populatedMap[path] = val.map((item) => {
                    const target = refStore.get(normalizeValue(item));
                    if (!target) return item;
                    const plain = target.toJSON();
                    return select ? applySelect(plain, select) : plain;
                });
            } else if (val) {
                const target = refStore.get(normalizeValue(val));
                if (target) {
                    const plain = target.toJSON();
                    populatedMap[path] = select ? applySelect(plain, select) : plain;
                }
            }
        }
        if (Object.keys(populatedMap).length > 0) {
            const origToJSON = doc.toJSON.bind(doc);
            doc.toJSON = function (...args) {
                const base = origToJSON(...args);
                return { ...base, ...populatedMap };
            };
        }
        return doc;
    }

    function cloneDoc(Model, doc) {
        const plain = doc.toObject();
        const cloned = new Model(plain);
        cloned.isNew = false;
        return cloned;
    }

    for (const Model of MODELS) {
        const store = stores.get(Model.modelName);

        Model.prototype.save = async function () {
            if (!this.createdAt && Model.schema.path("createdAt")) {
                this.createdAt = new Date();
            }
            if (Model.schema.path("updatedAt")) {
                this.updatedAt = new Date();
            }

            if (Model === User && this.isModified("password")) {
                const bcrypt = (await import("bcrypt")).default;
                const salt = await bcrypt.genSalt(10);
                this.password = await bcrypt.hash(this.password, salt);
            }
            if (Model === Task && this.isModified("status")) {
                this.completedAt = this.status === "Completed" ? new Date() : null;
            }

            await this.validate();
            this.isNew = false;
            store.set(this._id.toString(), cloneDoc(Model, this));
            return cloneDoc(Model, this);
        };

        Model.prototype.populate = async function (path, select) {
            return populateDoc(Model, this, [{ path, select }]);
        };

        Model.create = async function (payload) {
            if (Array.isArray(payload)) {
                return Promise.all(payload.map((item) => new Model(item).save()));
            }
            return new Model(payload).save();
        };

        Model.find = function (filter = {}) {
            return makeQuery((state) => {
                let items = [...store.values()]
                    .map((d) => cloneDoc(Model, d))
                    .filter((d) => matchesFilter(d.toObject(), filter));

                if (state.sortSpec) {
                    const [[field, dir]] = Object.entries(state.sortSpec);
                    items.sort((a, b) => {
                        const av = a[field];
                        const bv = b[field];
                        if (av === bv) return 0;
                        return (av > bv ? 1 : -1) * (dir >= 0 ? 1 : -1);
                    });
                }

                if (state.skipCount) {
                    items = items.slice(state.skipCount);
                }
                if (state.limitCount !== null) {
                    items = items.slice(0, state.limitCount);
                }

                if (state.selectSpec) {
                    return items.map((d) => applySelect(d.toJSON(), state.selectSpec));
                }

                return items.map((d) => populateDoc(Model, d, state.populates));
            });
        };

        Model.findOne = function (filter = {}) {
            return makeQuery((state) => {
                for (const d of store.values()) {
                    const cloned = cloneDoc(Model, d);
                    if (matchesFilter(cloned.toObject(), filter)) {
                        return populateDoc(Model, cloned, state.populates);
                    }
                }
                return null;
            });
        };

        Model.findById = function (id) {
            return Model.findOne({ _id: id });
        };

        Model.findOneAndUpdate = function (filter, update, opts = {}) {
            return makeQuery(async () => {
                for (const [key, stored] of store.entries()) {
                    const cloned = cloneDoc(Model, stored);
                    if (matchesFilter(cloned.toObject(), filter)) {
                        const before = cloneDoc(Model, stored);
                        const patch = update.$set ? update.$set : update;
                        Object.assign(cloned, patch);
                        if (Model.schema.path("updatedAt")) {
                            cloned.updatedAt = new Date();
                        }
                        if (opts.runValidators) {
                            await cloned.validate();
                        }
                        store.set(key, cloneDoc(Model, cloned));
                        return opts.new ? cloneDoc(Model, cloned) : before;
                    }
                }
                return null;
            });
        };

        Model.findByIdAndUpdate = function (id, update, opts = {}) {
            return Model.findOneAndUpdate({ _id: id }, update, opts);
        };

        Model.findOneAndDelete = function (filter) {
            return makeQuery(() => {
                for (const [key, stored] of store.entries()) {
                    const cloned = cloneDoc(Model, stored);
                    if (matchesFilter(cloned.toObject(), filter)) {
                        store.delete(key);
                        return cloned;
                    }
                }
                return null;
            });
        };

        Model.updateMany = async function (filter, update) {
            let modifiedCount = 0;
            const patch = update.$set ? update.$set : update;
            for (const [key, stored] of store.entries()) {
                const cloned = cloneDoc(Model, stored);
                if (matchesFilter(cloned.toObject(), filter)) {
                    Object.assign(cloned, patch);
                    if (Model.schema.path("updatedAt")) {
                        cloned.updatedAt = new Date();
                    }
                    store.set(key, cloneDoc(Model, cloned));
                    modifiedCount += 1;
                }
            }
            return { modifiedCount };
        };

        Model.countDocuments = async function (filter = {}) {
            let count = 0;
            for (const stored of store.values()) {
                if (matchesFilter(stored.toObject(), filter)) {
                    count += 1;
                }
            }
            return count;
        };
    }

    return {
        clear() {
            for (const store of stores.values()) {
                store.clear();
            }
        },
    };
}
