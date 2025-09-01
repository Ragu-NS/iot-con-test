export async function onRequestGet(context) {
    const db = context.env.iot_devices;
    // return new Response(JSON.stringify([]));
    const { results } = await db.prepare('SELECT * FROM devices ORDER BY last_seen DESC').all();
    return new Response(JSON.stringify(results), {
        headers: { 'Content-Type': 'application/json' }
    });
}

export async function onRequestPost(context) {
    const db = context.env.iot_devices;
    const { request } = context;
    try {
        const raw = await request.text();
        let name, status;
        try {
            const body = JSON.parse(raw);
            name = body.name;
            status = body.status;
        } catch (jsonErr) {
            return new Response('Invalid JSON: ' + raw, { status: 400 });
        }
        if (!name || !status) {
            return new Response('Missing name or status. Raw: ' + raw, { status: 400 });
        }
        try {
            await db.prepare(`INSERT INTO devices (name, status, last_seen)
                VALUES (?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(name) DO UPDATE SET status=excluded.status, last_seen=CURRENT_TIMESTAMP`).bind(name, status).run();
            return new Response('Device upserted', { status: 201 });
        } catch (sqlErr) {
            return new Response('SQL error: ' + sqlErr.message, { status: 500 });
        }
    } catch (e) {
        return new Response('Unknown error: ' + e.message, { status: 500 });
    }
}
