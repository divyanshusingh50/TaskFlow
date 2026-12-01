import http from "node:http";
import { PassThrough } from "node:stream";

export async function dispatchRequest(app, path, { method = "GET", token, body } = {}) {
    return new Promise((resolve, reject) => {
        const socket = new PassThrough();
        socket.remoteAddress = "127.0.0.1";
        socket.destroy = () => {};

        const req = new http.IncomingMessage(socket);
        req.method = method.toUpperCase();
        req.url = path;

        const payload = body !== undefined ? Buffer.from(JSON.stringify(body), "utf8") : null;
        req.headers = {
            host: "127.0.0.1",
            "content-type": "application/json",
            ...(payload ? { "content-length": String(payload.length) } : {}),
            ...(token ? { authorization: `Bearer ${token}` } : {}),
        };

        const res = new http.ServerResponse(req);
        const chunks = [];
        res.write = (chunk) => {
            if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            return true;
        };
        res.end = (chunk) => {
            if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            const raw = Buffer.concat(chunks).toString("utf8");
            let json = null;
            try {
                json = raw ? JSON.parse(raw) : null;
            } catch {
                json = raw;
            }
            resolve({ status: res.statusCode, json });
        };

        app.handle(req, res, (err) => {
            if (err) reject(err);
        });

        if (payload) {
            req.push(payload);
        }
        req.push(null);
    });
}
