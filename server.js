const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'slao_database.json');

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.static(__dirname));

function loadDB() {
    if (!fs.existsSync(DB_FILE)) {
        const initData = { orders: [], reviews: [], likes: [], complaints: [], customers: [], products: [], settings: {} };
        fs.writeFileSync(DB_FILE, JSON.stringify(initData, null, 2));
        return initData;
    }
    try {
        const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        return {
            orders: parsed.orders || [],
            reviews: parsed.reviews || [],
            likes: parsed.likes || [],
            complaints: parsed.complaints || [],
            customers: parsed.customers || [],
            products: parsed.products || [],
            settings: parsed.settings || {}
        };
    } catch (e) {
        return { orders: [], reviews: [], likes: [], complaints: [], customers: [] };
    }
}

function saveDB(db) {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

app.get('/api/health', (req, res) => {
    res.json({ ok: true, message: 'SLAO Backend & Database Active' });
});

// CUSTOMERS (Google Sign-In & Profile Updates synced to Admin Portal)
app.get('/api/customers', (req, res) => {
    const db = loadDB();
    res.json(db.customers);
});

function upsertCustomerInDB(db, incoming) {
    const email = (incoming.email || '').trim();
    const phone = (incoming.phone || '').trim();
    const name = (incoming.name || '').trim();
    const key = email ? email.toLowerCase() : (phone ? ('phone:' + phone.replace(/\D/g, '')) : (name ? ('name:' + name.toLowerCase()) : ''));
    if (!key) return null;

    const idx = db.customers.findIndex(c => {
        const cKey = (c.email || '').trim()
            ? (c.email || '').trim().toLowerCase()
            : ((c.phone || '').trim() ? ('phone:' + (c.phone || '').replace(/\D/g, '')) : ('name:' + (c.name || '').trim().toLowerCase()));
        return cKey === key;
    });

    const prev = idx !== -1 ? db.customers[idx] : {};
    const nowStr = new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const record = {
        id: prev.id || ('CUST-' + Date.now()),
        name: name || prev.name || 'Customer',
        email: email || prev.email || '',
        phone: phone || prev.phone || '',
        altPhone: (incoming.altPhone || '').trim() || prev.altPhone || '',
        province: (incoming.province || '').trim() || prev.province || '',
        city: (incoming.city || '').trim() || prev.city || '',
        postalCode: (incoming.postalCode || '').trim() || prev.postalCode || '',
        address: (incoming.address || '').trim() || prev.address || '',
        picture: incoming.picture !== undefined && incoming.picture !== '' ? incoming.picture : (prev.picture || ''),
        provider: incoming.provider || prev.provider || 'Checkout / Store',
        totalOrders: incoming.incrementOrder ? ((prev.totalOrders || 0) + 1) : (prev.totalOrders || 0),
        lastOrderId: incoming.lastOrderId || prev.lastOrderId || '',
        updatedAt: nowStr
    };

    if (idx !== -1) db.customers[idx] = record;
    else db.customers.unshift(record);
    return record;
}

app.post('/api/customers', (req, res) => {
    const db = loadDB();
    const saved = upsertCustomerInDB(db, req.body || {});
    if (!saved) return res.status(400).json({ error: 'Customer name, phone, or email required' });
    saveDB(db);
    res.json(saved);
});

// ORDERS
app.get('/api/orders', (req, res) => {
    const db = loadDB();
    res.json(db.orders);
});

app.post('/api/orders', (req, res) => {
    const db = loadDB();
    const order = req.body;
    const oid = order.orderId || order.voucherId || ('SLAO-' + Math.floor(100000 + Math.random() * 900000));
    order.orderId = oid;
    order.voucherId = oid;
    const idx = db.orders.findIndex(o => (o.orderId || o.voucherId) === oid);
    if (idx !== -1) db.orders[idx] = { ...db.orders[idx], ...order };
    else db.orders.unshift(order);
    upsertCustomerInDB(db, {
        name: order.name,
        email: order.email || '',
        phone: order.phone || '',
        altPhone: order.altPhone || '',
        province: order.province || '',
        city: order.city || '',
        postalCode: order.postalCode || '',
        address: order.address || '',
        provider: 'Order Checkout',
        incrementOrder: true,
        lastOrderId: oid
    });
    saveDB(db);
    res.status(201).json(order);
});

app.put('/api/orders/:orderId', (req, res) => {
    const db = loadDB();
    const oid = req.params.orderId;
    const idx = db.orders.findIndex(o => (o.orderId || o.voucherId) === oid);
    if (idx === -1) return res.status(404).json({ error: 'Order not found' });
    db.orders[idx] = { ...db.orders[idx], ...req.body };
    saveDB(db);
    res.json(db.orders[idx]);
});

// REVIEWS
app.get('/api/reviews', (req, res) => {
    const db = loadDB();
    const { productId } = req.query;
    if (productId) {
        return res.json(db.reviews.filter(r => Number(r.productId) === Number(productId)));
    }
    res.json(db.reviews);
});

app.post('/api/reviews', (req, res) => {
    const db = loadDB();
    const rev = {
        id: 'REV-' + Date.now(),
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        ...req.body
    };
    db.reviews.unshift(rev);
    saveDB(db);
    res.status(201).json(rev);
});

// LIKES
app.get('/api/likes', (req, res) => {
    const db = loadDB();
    res.json(db.likes);
});

app.post('/api/likes', (req, res) => {
    const db = loadDB();
    const { productId, productName, customerName, customerEmail, liked } = req.body;
    const emailKey = (customerEmail || 'guest@slao.pk').toLowerCase();
    db.likes = db.likes.filter(l => !(Number(l.productId) === Number(productId) && (l.customerEmail || '').toLowerCase() === emailKey));
    if (liked !== false) {
        db.likes.unshift({
            id: 'LIK-' + Date.now(),
            productId: Number(productId),
            productName: productName || ('Product #' + productId),
            customerName: customerName || 'Guest Customer',
            customerEmail: customerEmail || 'guest@slao.pk',
            date: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        });
    }
    saveDB(db);
    res.json({ ok: true, likes: db.likes });
});

// COMPLAINTS
app.get('/api/complaints', (req, res) => {
    const db = loadDB();
    res.json(db.complaints);
});

app.post('/api/complaints', (req, res) => {
    const db = loadDB();
    const cmp = {
        id: 'CMP-' + Date.now(),
        status: 'Open',
        date: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        ...req.body
    };
    db.complaints.unshift(cmp);
    saveDB(db);
    res.status(201).json(cmp);
});

app.put('/api/complaints/:id', (req, res) => {
    const db = loadDB();
    const idx = db.complaints.findIndex(c => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Complaint not found' });
    db.complaints[idx] = { ...db.complaints[idx], ...req.body };
    saveDB(db);
    res.json(db.complaints[idx]);
});


// PASSWORD RESET VERIFICATION CODE EMAIL / SMS API
const MAIL_CFG_FILE = path.join(__dirname, 'slao_mail_config.json');

function getMailConfig() {
    let fileCfg = {};
    try {
        if (fs.existsSync(MAIL_CFG_FILE)) {
            fileCfg = JSON.parse(fs.readFileSync(MAIL_CFG_FILE, 'utf8')) || {};
        }
    } catch (e) {}
    return {
        user: process.env.SLAO_SMTP_USER || process.env.SMTP_USER || fileCfg.user || 'slaocollections@gmail.com',
        pass: process.env.SLAO_SMTP_PASS || process.env.SMTP_PASS || fileCfg.pass || '',
        host: process.env.SLAO_SMTP_HOST || fileCfg.host || 'smtp.gmail.com',
        port: Number(process.env.SLAO_SMTP_PORT || fileCfg.port || 587)
    };
}

app.post('/api/send-reset-code', async (req, res) => {
    const { method, contact, code } = req.body || {};
    if (!contact || !code) {
        return res.status(400).json({ ok: false, error: 'Contact and code are required' });
    }

    const cfg = getMailConfig();

    if (method === 'email') {
        if (!cfg.pass) {
            return res.json({
                ok: true,
                emailed: false,
                needsAppPassword: true,
                senderEmail: cfg.user,
                error: 'Gmail App Password not configured yet for slaocollections@gmail.com'
            });
        }
        try {
            const nodemailer = require('nodemailer');
            const transporter = nodemailer.createTransport({
                host: cfg.host,
                port: cfg.port,
                secure: cfg.port === 465,
                auth: { user: cfg.user, pass: cfg.pass }
            });

            await transporter.sendMail({
                from: `"SLAO Collections" <${cfg.user}>`,
                to: contact,
                subject: 'SLAO Collections - Your Password Reset Code',
                html: `
                    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
                        <div style="background:#6b182b;color:#ffffff;padding:18px 22px;">
                            <h2 style="margin:0;font-size:20px;letter-spacing:1px;">SLAO COLLECTIONS</h2>
                            <p style="margin:4px 0 0;font-size:12px;color:#f3d26b;">Account Password Reset Verification</p>
                        </div>
                        <div style="padding:22px;color:#1f2937;font-size:14px;line-height:1.6;">
                            <p>Assalam-o-Alaikum,</p>
                            <p>Use the verification code below to reset your SLAO Collections account password:</p>
                            <div style="margin:18px 0;padding:14px;background:#fcf8f3;border:2px dashed #6b182b;border-radius:10px;text-align:center;">
                                <span style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#6b182b;">${code}</span>
                            </div>
                            <p style="font-size:12px;color:#6b7280;">Sent from ${cfg.user}. If you did not request this code, please ignore this email.</p>
                        </div>
                    </div>
                `
            });
            return res.json({ ok: true, emailed: true, senderEmail: cfg.user, message: 'Verification code sent to your email.' });
        } catch (err) {
            console.warn('SMTP send error:', err.message);
            return res.json({ ok: true, emailed: false, senderEmail: cfg.user, error: err.message });
        }
    }

    return res.json({ ok: true, emailed: false, reason: 'Non-email method' });
});


// DYNAMIC PRODUCTS & STOREFRONT SETTINGS API
app.get('/api/products', (req, res) => {
    const db = loadDB();
    res.json(db.products || []);
});

app.post('/api/products', (req, res) => {
    const db = loadDB();
    db.products = db.products || [];
    const prod = req.body;
    if (!prod || !prod.name) return res.status(400).json({ error: 'Product name required' });
    const id = Number(prod.id) || (db.products.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1);
    prod.id = id;
    const idx = db.products.findIndex(p => Number(p.id) === id);
    if (idx !== -1) db.products[idx] = { ...db.products[idx], ...prod };
    else db.products.push(prod);
    saveDB(db);
    res.status(201).json(prod);
});

app.delete('/api/products/:id', (req, res) => {
    const db = loadDB();
    const id = Number(req.params.id);
    db.products = (db.products || []).filter(p => Number(p.id) !== id);
    saveDB(db);
    res.json({ ok: true, deletedId: id });
});

app.get('/api/settings', (req, res) => {
    const db = loadDB();
    res.json(db.settings || {});
});

app.post('/api/settings', (req, res) => {
    const db = loadDB();
    db.settings = { ...(db.settings || {}), ...(req.body || {}) };
    saveDB(db);
    res.json(db.settings);
});

app.listen(PORT, () => {
    console.log(`SLAO Store Server & Database running at http://localhost:${PORT}`);
});
