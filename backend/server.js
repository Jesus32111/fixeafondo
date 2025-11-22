import express from 'express';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import 'dotenv/config';
import { client, initializeDb, seedAdminUser } from './db.js';
import http from 'http';
import { Server } from 'socket.io';

const app = express();
const PORT = process.env.PORT || 3001;

// 🔑 Crear servidor HTTP para Express y Socket.io
const httpServer = http.createServer(app);

// 🔑 Configuración de CORS dinámica
const corsOriginsString = process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:5173';
const allowedOrigins = corsOriginsString.split(',').map(s => s.trim());

// Middleware de Express
app.use(cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
}));
app.use(express.json());

// 🔑 Inicializar Socket.io
const io = new Server(httpServer, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
    }
});

// 🔑 Mapa para rastrear usuarios logueados/pendientes: userId -> socketId
const userSocketMap = new Map();

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // El cliente envía su ID al conectarse (para usuarios logueados)
    socket.on('registerUser', (userId) => {
        if (userId) {
            userSocketMap.set(userId, socket.id);
            console.log(`User ${userId} registered with socket ${socket.id}`);
        }
    });

    socket.on('disconnect', () => {
        // Eliminar el usuario del mapa al desconectarse
        for (let [userId, socketId] of userSocketMap.entries()) {
            if (socketId === socket.id) {
                userSocketMap.delete(userId);
                console.log(`User ${userId} disconnected.`);
                break;
            }
        }
        console.log('User disconnected');
    });

    // 🔑 Evento para notificar al cliente que debe refrescar productos
    socket.on('requestProductRefresh', () => {
        io.emit('productsUpdated');
    });
});



async function checkAndExpirePremium(user) {
    // Solo verificamos si es Premium y tiene fecha de expiración
    if (user.role === 'Distribuidor Premium' && user.premium_expires_at) {
        const now = new Date();
        const expirationDate = new Date(user.premium_expires_at);

        // Si la fecha actual es mayor a la de expiración (YA VENCIÓ)
        if (now > expirationDate) {
            console.log(`⚠️ Membresía Premium de ${user.username} ha expirado. Degradando a Distribuidor...`);

            // 🟢 CAMBIO CRÍTICO: Degradamos a 'distribuidor' (mantiene panel, pierde 10% y precios dorados)
            // También borramos la fecha de expiración (NULL) para limpiar
            await client.execute({
                sql: "UPDATE users SET role = 'distribuidor', premium_expires_at = NULL WHERE id = ?",
                args: [user.id]
            });

            // Retornamos el nuevo rol actualizado para que el frontend lo sepa de inmediato
            return 'distribuidor';
        }
    }
    // Si no ha expirado o no es premium, devolvemos su rol actual
    return user.role;
}



// 🔹 Generador de código personal de referido (ABC123)
function generateReferralCode() {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const numbers = "0123456789";
    const randomLetters = Array(3).fill(0).map(() => letters[Math.floor(Math.random() * letters.length)]).join("");
    const randomNumbers = Array(3).fill(0).map(() => numbers[Math.floor(Math.random() * numbers.length)]).join("");
    return randomLetters + randomNumbers;
}

// --- Product Management Routes (NUEVOS) ---

// 🔑 ENDPOINT: Crear Producto y Registrar Stock
// 🔑 ENDPOINT CORREGIDO: Crear Producto y Registrar Stock
// Crear Producto y Registrar Stock (Asegurando provider_user_id)
app.post('/products', async (req, res) => {
    const {
        name, platform, description, productDetails, instructions, // 🟢 Nuevos campos
        isRenewable, delivery, duration, type,
        priceStandard, pricePremium, priceRenewalStandard, priceRenewalPremium,
        imageUrl, images, stock, provider, iconName, creatorUserId, credentials
    } = req.body;

    if (!name || !platform || !priceStandard || !creatorUserId || !imageUrl) {
        return res.status(400).json({ message: 'Faltan campos obligatorios.' });
    }

    try {
        // 1. Insertar Producto
        const result = await client.execute({
            sql: `INSERT INTO products (
                name, platform, description, product_details, instructions, 
                is_renewable, delivery, duration, type,
                price_standard, price_premium, price_renewal_standard, price_renewal_premium,
                image_url, images, stock, provider, icon_name, creator_user_id, is_published, publication_end_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
                name,
                platform,
                description, // Terms
                productDetails || null, // 🟢 Guardar detalle
                instructions || null,   // 🟢 Guardar instrucciones
                isRenewable ? 1 : 0,
                delivery,
                duration,
                type,
                priceStandard,
                pricePremium,
                priceRenewalStandard,
                priceRenewalPremium,
                imageUrl,
                JSON.stringify(images),
                stock,
                provider,
                iconName,
                creatorUserId,
                0, // is_published
                null // publication_end_date
            ]
        });

        const newProductId = result.lastInsertRowid ? result.lastInsertRowid.toString() : null;

        // 2. Guardar Stock
        if (credentials && Array.isArray(credentials) && credentials.length > 0) {
            for (const item of credentials) {
                await client.execute({
                    sql: `INSERT INTO product_stock (product_id, provider_user_id, data, is_sold) VALUES (?, ?, ?, 0)`,
                    args: [newProductId, creatorUserId, JSON.stringify(item)]
                });
            }
        }

        io.emit('productsUpdated');
        res.status(201).json({ message: 'Producto creado exitosamente.', productId: newProductId });
    } catch (error) {
        console.error('Product creation error:', error);
        res.status(500).json({ message: 'Error al crear el producto.', details: error.message });
    }
});

// 🔑 ENDPOINT: Obtener todos los productos (Catálogo)
// 🔑 ENDPOINT: Obtener todos los productos (Catálogo - AHORA FILTRADO POR PUBLICACIÓN)
app.get('/products', async (req, res) => {
    try {
        const result = await client.execute({
            sql: `SELECT * FROM products WHERE is_published = 1 AND publication_end_date > CURRENT_TIMESTAMP`,
            args: []
        });
        const products = result.rows.map(p => ({
            id: p.id,
            name: p.name,
            platform: p.platform,
            description: p.description,
            productDetails: p.product_details, // 🟢 ENVIAR DETALLE AL CATÁLOGO
            // instructions: p.instructions, // 🔒 NO ENVIAR INSTRUCCIONES (Son privadas)
            isRenewable: p.is_renewable === 1,
            delivery: p.delivery,
            duration: p.duration,
            type: p.type,
            priceStandard: p.price_standard || 0,
            pricePremium: p.price_premium || 0,
            priceRenewalStandard: p.price_renewal_standard || 0,
            priceRenewalPremium: p.price_renewal_premium || 0,
            imageUrl: p.image_url,
            images: JSON.parse(p.images || '[]'),
            stock: p.stock || 0,
            provider: p.provider,
            iconName: p.icon_name,
            creatorUserId: p.creator_user_id,
            isPublished: p.is_published === 1,
            publicationEndDate: p.publication_end_date,
            isBestSeller: p.is_best_seller === 1,
            isOffer: p.is_offer === 1,
            isTrending: p.is_trending === 1
        }));
        res.status(200).json(products);
    } catch (error) {
        console.error('Fetch products error:', error);
        res.status(500).json({ message: 'Error al obtener productos.' });
    }
});

app.post('/product/update', async (req, res) => {
    const {
        id, name, platform, description, productDetails, instructions, // 🟢 Nuevos campos
        isRenewable, delivery, duration, type,
        priceStandard, pricePremium, priceRenewalStandard, priceRenewalPremium,
        imageUrl, images, credentials
    } = req.body;

    if (!id) return res.status(400).json({ message: 'ID de producto requerido.' });

    try {
        // 1. Actualizar datos del producto
        await client.execute({
            sql: `UPDATE products SET 
                name = ?, platform = ?, description = ?, product_details = ?, instructions = ?,
                is_renewable = ?, delivery = ?, duration = ?, type = ?,
                price_standard = ?, price_premium = ?, price_renewal_standard = ?, price_renewal_premium = ?,
                image_url = ?, images = ?
                WHERE id = ?`,
            args: [
                name, platform, description, productDetails, instructions, // 🟢 Actualizar campos
                isRenewable ? 1 : 0, delivery, duration, type,
                priceStandard, pricePremium, priceRenewalStandard, priceRenewalPremium,
                imageUrl, JSON.stringify(images),
                id
            ]
        });

        // 2. Si hay stock NUEVO para añadir (opcional en edición)
        if (credentials && Array.isArray(credentials) && credentials.length > 0) {
            const prodResult = await client.execute({ sql: "SELECT creator_user_id, stock FROM products WHERE id = ?", args: [id] });
            const creatorId = prodResult.rows[0]?.creator_user_id;
            const currentStock = prodResult.rows[0]?.stock || 0;

            if (creatorId) {
                for (const item of credentials) {
                    await client.execute({
                        sql: `INSERT INTO product_stock (product_id, provider_user_id, data, is_sold) VALUES (?, ?, ?, 0)`,
                        args: [id, creatorId, JSON.stringify(item)]
                    });
                }
                const newStockTotal = currentStock + credentials.length;
                await client.execute({ sql: "UPDATE products SET stock = ? WHERE id = ?", args: [newStockTotal, id] });
            }
        }

        io.emit('productsUpdated');
        res.status(200).json({ message: 'Producto actualizado correctamente.' });

    } catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({ message: 'Error al actualizar el producto.' });
    }
});

// 🔑 NUEVO ENDPOINT: Obtener todos los productos creados por un usuario específico (Incluyendo no publicados)
app.get('/products/supplier/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const result = await client.execute({
            sql: `SELECT * FROM products WHERE creator_user_id = ?`,
            args: [userId]
        });

        const products = result.rows.map(p => ({
            id: p.id,
            name: p.name,
            platform: p.platform,
            description: p.description, // Terms
            productDetails: p.product_details, // 🟢 RECUPERAR DETALLE
            instructions: p.instructions,      // 🟢 RECUPERAR INSTRUCCIONES
            stock: p.stock || 0,
            priceStandard: p.price_standard || 0,
            pricePremium: p.price_premium || 0,
            priceRenewalStandard: p.price_renewal_standard || 0,
            priceRenewalPremium: p.price_renewal_premium || 0,
            imageUrl: p.image_url,
            images: JSON.parse(p.images || '[]'),
            isRenewable: p.is_renewable === 1,
            delivery: p.delivery,
            duration: p.duration,
            type: p.type,
            isPublished: p.is_published === 1,
            publicationEndDate: p.publication_end_date,
        }));

        res.status(200).json(products);
    } catch (error) {
        console.error('Fetch supplier products error:', error);
        res.status(500).json({ message: 'Error al obtener productos del proveedor.' });
    }
});
// 🔑 ENDPOINT: Obtener productos creados por un usuario específico (Para el panel del proveedor)
// 🔑 GET User Profile Details (ROBUSTO)
app.get('/profile/:userId', async (req, res) => {
    const { userId } = req.params;

    try {
        const result = await client.execute({
            sql: 'SELECT id, username, email, phone, created_at, referral_code, role, transactions_history, balance, discount_percentage, premium_expires_at FROM users WHERE id = ?',
            args: [userId]
        });

        if (result.rows.length === 0) return res.status(404).json({ message: 'Usuario no encontrado.' });

        let user = result.rows[0];
        // Verificar rol premium
        try {
            const currentRole = await checkAndExpirePremium(user);
            user.role = currentRole;
        } catch (e) { console.error("Error checking premium:", e); }

        const date = new Date(user.created_at);
        const formattedDate = date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });
        const transactionsHistory = JSON.parse(user.transactions_history || '[]');

        // 🟢 ENRIQUECIMIENTO SEGURO
        const enrichedTransactions = await Promise.all(transactionsHistory.map(async (tx) => {
            try {
                // Solo intentamos enriquecer si tiene credenciales y stockId
                if (tx.details && tx.details.fullCredentials && Array.isArray(tx.details.fullCredentials)) {
                    const stockIds = tx.details.fullCredentials
                        .map((cred) => cred.stockId)
                        .filter((id) => id !== undefined && id !== null);

                    if (stockIds.length > 0) {
                        const idsString = stockIds.join(',');

                        // Consulta Segura: Si falla (por columnas faltantes), salta al catch y devuelve la tx original
                        const stockDetailsResult = await client.execute({
                            sql: `SELECT ps.id, ps.client_name, ps.client_phone, u.phone as provider_phone, u.username as provider_name 
                                  FROM product_stock ps
                                  JOIN users u ON ps.provider_user_id = u.id
                                  WHERE ps.id IN (${idsString})`,
                            args: []
                        });

                        const stockMap = stockDetailsResult.rows.reduce((map, row) => {
                            map[row.id] = {
                                clientName: row.client_name,
                                clientPhone: row.client_phone,
                                providerPhone: row.provider_phone,
                                providerName: row.provider_name
                            };
                            return map;
                        }, {});

                        const updatedCredentials = tx.details.fullCredentials.map((cred) => {
                            const info = stockMap[cred.stockId] || {};
                            return { ...cred, ...info };
                        });

                        return { ...tx, details: { ...tx.details, fullCredentials: updatedCredentials } };
                    }
                }
            } catch (err) {
                // Si falla el enriquecimiento, solo lo logueamos y devolvemos la transacción sin cambios
                console.warn(`⚠️ No se pudo enriquecer la transacción ${tx.id}:`, err.message);
            }
            return tx;
        }));

        res.status(200).json({
            username: user.username,
            email: user.email,
            phone: user.phone,
            registrationDate: formattedDate,
            role: user.role,
            status: 'Activa',
            balance: user.balance,
            profileImageUrl: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
            referralCode: user.referral_code,
            transactionsHistory: enrichedTransactions,
            discountPercentage: user.discount_percentage,
            premiumExpiresAt: user.premium_expires_at
        });

    } catch (error) {
        console.error('Profile fetch error:', error);
        res.status(500).json({ message: 'Error interno del servidor al obtener el perfil.' });
    }
});
// --- Authentication Routes ---

// Get User Profile Details
// Get User Profile Details
app.get('/profile/:userId', async (req, res) => {
    const { userId } = req.params;

    try {
        const result = await client.execute({
            sql: 'SELECT username, email, phone, created_at, referral_code, role, transactions_history, balance, discount_percentage FROM users WHERE id = ?',
            args: [userId]
        });

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        const user = result.rows[0];

        const date = new Date(user.created_at);
        const formattedDate = date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });

        const transactionsHistory = JSON.parse(user.transactions_history || '[]');

        // 🔑 LÓGICA DE ENRIQUECIMIENTO: ELIMINACIÓN DE ANOTACIONES DE TIPO
        const enrichedTransactions = await Promise.all(transactionsHistory.map(async (tx) => {
            if (tx.details && tx.details.fullCredentials && Array.isArray(tx.details.fullCredentials)) {

                // 1. Obtener la lista de stock IDs del historial 
                const stockIds = tx.details.fullCredentials.map((cred) => cred.stockId).filter((id) => id !== undefined && id !== null);

                if (stockIds.length > 0) {
                    const idsString = stockIds.join(',');

                    // 2. Consultar la tabla product_stock para obtener los detalles actualizados
                    const stockDetailsResult = await client.execute({
                        sql: `SELECT id, client_name, client_phone FROM product_stock WHERE id IN (${idsString})`,
                        args: []
                    });

                    // 3. Crear mapa de datos de cliente
                    const clientDataMap = stockDetailsResult.rows.reduce((map, row) => {
                        map[row.id] = { clientName: row.client_name, clientPhone: row.client_phone };
                        return map;
                    }, {});

                    // 4. Fusionar la información del cliente con los detalles de la credencial
                    const updatedCredentials = tx.details.fullCredentials.map((cred) => {
                        const clientInfo = clientDataMap[cred.stockId] || {};
                        return {
                            ...cred,
                            ...clientInfo, // Añade clientName y clientPhone
                        };
                    });

                    return {
                        ...tx,
                        details: {
                            ...tx.details,
                            fullCredentials: updatedCredentials,
                        },
                    };
                }
            }
            return tx;
        }));


        res.status(200).json({
            username: user.username,
            email: user.email,
            phone: user.phone,
            registrationDate: formattedDate,
            role: user.role,
            status: 'Activa',
            balance: user.balance,
            profileImageUrl: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
            referralCode: user.referral_code,
            transactionsHistory: enrichedTransactions, // CRÍTICO: Usar enrichedTransactions
            discountPercentage: user.discount_percentage,
        });

    } catch (error) {
        console.error('Profile fetch error:', error);
        res.status(500).json({ message: 'Error interno del servidor al obtener el perfil.' });
    }
});

// --- Admin Routes ---



// 🔑 ENDPOINT: Obtener usuarios pendientes de aprobación
app.get('/admin/pending-users', async (req, res) => {
    try {
        // Hacemos LEFT JOIN para traer el código del usuario que lo refirió (si existe)
        // Si referred_by_user_id es NULL, asumimos que usó 'BLD231'
        const result = await client.execute({
            sql: `
                SELECT u.id, u.username, u.email, u.created_at, u.role, r.referral_code as referrer_code
                FROM users u
                LEFT JOIN users r ON u.referred_by_user_id = r.id
                WHERE u.is_approved = 0 AND u.role = ?
            `,
            args: ['Pending']
        });

        const pendingUsers = result.rows.map(user => ({
            id: user.id,
            username: user.username,
            email: user.email,
            registrationDate: new Date(user.created_at).toLocaleDateString('es-ES'),
            // Si tiene referrer_code (usuario real), úsalo. Si es null, fue BLD231.
            referralCodeUsed: user.referrer_code || 'BLD231',
        }));

        res.status(200).json(pendingUsers);

    } catch (error) {
        console.error('Admin fetch pending users error:', error);
        res.status(500).json({ message: 'Error al obtener pendientes.' });
    }
});


// 🔑 ENDPOINT MODIFICADO: Aprobar usuario (Ahora notifica el resultado)
app.post('/admin/user/approve', async (req, res) => {
    const { userId } = req.body;
    const numericUserId = parseInt(userId);

    if (!numericUserId) return res.status(400).json({ message: 'ID requerido.' });

    try {
        // 1. Generar código de referido único (Intenta hasta 10 veces si hay colisión)
        let newReferralCode;
        let isUnique = false;
        let attempts = 0;

        while (!isUnique && attempts < 10) {
            const code = generateReferralCode();
            const check = await client.execute({
                sql: "SELECT id FROM users WHERE referral_code = ?",
                args: [code]
            });

            if (check.rows.length === 0) {
                newReferralCode = code;
                isUnique = true;
            }
            attempts++;
        }

        if (!newReferralCode) {
            return res.status(500).json({ message: 'Error al generar código único.' });
        }

        // 2. Actualizar usuario: Aprobar, asignar Rol distribuidor y guardar su nuevo Código
        await client.execute({
            sql: 'UPDATE users SET is_approved = 1, role = ?, referral_code = ? WHERE id = ?',
            args: ['distribuidor', newReferralCode, numericUserId]
        });

        // Actualizar tablas de admin
        io.emit('pendingUsersUpdated');
        io.emit('usersUpdated');

        // 🔥 3. Notificar al usuario con su nuevo código para la fiesta
        const targetSocketId = userSocketMap.get(numericUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit('applicationResult', {
                status: 'approved',
                referralCode: newReferralCode // Enviamos el código generado
            });
        }

        res.status(200).json({ message: 'Usuario aprobado y código generado: ' + newReferralCode });
    } catch (error) {
        console.error('Error approving:', error);
        res.status(500).json({ message: 'Error al aprobar.' });
    }
});

app.post('/admin/user/remove-referral', async (req, res) => {
    const { userId } = req.body;
    const numericUserId = parseInt(userId);

    if (!numericUserId) {
        return res.status(400).json({ message: 'ID de usuario requerido.' });
    }

    try {
        // Actualizamos el usuario poniendo su código en NULL
        await client.execute({
            sql: "UPDATE users SET referral_code = NULL WHERE id = ?",
            args: [numericUserId]
        });

        // Emitir evento para actualizar la tabla en tiempo real
        io.emit('usersUpdated');

        res.status(200).json({ message: 'Código de referido eliminado correctamente.' });

    } catch (error) {
        console.error('Error removing referral code:', error);
        res.status(500).json({ message: 'Error interno al eliminar el código.' });
    }
});

// 🟢 OBTENER CATEGORÍAS
app.get('/categories', async (req, res) => {
    try {
        const result = await client.execute('SELECT * FROM categories');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener categorías.' });
    }
});

// 🟢 CREAR CATEGORÍA
app.post('/categories', async (req, res) => {
    const { name, logoUrl } = req.body;
    if (!name) return res.status(400).json({ message: 'Nombre requerido.' });

    try {
        await client.execute({
            sql: 'INSERT INTO categories (name, logo_url) VALUES (?, ?)',
            args: [name, logoUrl || '']
        });
        io.emit('categoriesUpdated'); // Notificar a todos
        res.status(201).json({ message: 'Categoría creada.' });
    } catch (error) {
        res.status(500).json({ message: 'Error al crear categoría.' });
    }
});

// 🟢 EDITAR CATEGORÍA
app.put('/categories/:id', async (req, res) => {
    const { id } = req.params;
    const { name, logoUrl } = req.body;

    try {
        // 1. Obtener nombre anterior para actualizar productos asociados
        const oldCat = await client.execute({ sql: 'SELECT name FROM categories WHERE id = ?', args: [id] });

        if (oldCat.rows.length > 0) {
            const oldName = oldCat.rows[0].name;

            // 2. Actualizar Categoría
            await client.execute({
                sql: 'UPDATE categories SET name = ?, logo_url = ? WHERE id = ?',
                args: [name, logoUrl, id]
            });

            // 3. Actualizar productos asociados si el nombre cambió
            if (oldName !== name) {
                await client.execute({
                    sql: 'UPDATE products SET platform = ? WHERE platform = ?',
                    args: [name, oldName]
                });
                io.emit('productsUpdated'); // Refrescar productos también
            }
        }

        io.emit('categoriesUpdated');
        res.json({ message: 'Categoría actualizada.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al actualizar.' });
    }
});

// 🟢 ELIMINAR CATEGORÍA
app.delete('/categories/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await client.execute({ sql: 'DELETE FROM categories WHERE id = ?', args: [id] });
        io.emit('categoriesUpdated');
        res.json({ message: 'Categoría eliminada.' });
    } catch (error) {
        res.status(500).json({ message: 'Error al eliminar.' });
    }
});

// 🟢 1. ENDPOINT: Obtener detalles de items de una venta agrupada (para poder devolver uno por uno)
app.post('/supplier/sales/details', async (req, res) => {
    const { providerId, buyerId, productId, soldAt } = req.body;
    try {
        const result = await client.execute({
            sql: `SELECT id, data FROM product_stock WHERE provider_user_id = ? AND sold_to_user_id = ? AND product_id = ? AND sold_at = ? AND is_sold = 1`,
            args: [providerId, buyerId, productId, soldAt]
        });
        res.status(200).json(result.rows.map(r => ({ id: r.id, data: JSON.parse(r.data) })));
    } catch (error) { res.status(500).json({ message: 'Error.' }); }
});

// 🟢 2. ENDPOINT: PROCESAR DEVOLUCIÓN (REFUND)
app.post('/supplier/refund', async (req, res) => {
    const { stockId, amountToRefund } = req.body;
    try {
        // 1. Obtener info de la venta
        const stockRes = await client.execute({ sql: `SELECT sold_to_user_id, product_id FROM product_stock WHERE id = ?`, args: [stockId] });
        if (stockRes.rows.length === 0) return res.status(404).json({ message: 'No encontrado.' });
        const { sold_to_user_id: buyerId, product_id: productId } = stockRes.rows[0];

        // 2. Obtener datos para el historial
        const prodRes = await client.execute({ sql: 'SELECT name FROM products WHERE id = ?', args: [productId] });
        const productName = prodRes.rows[0].name;

        // 3. Devolver dinero al usuario
        const userRes = await client.execute({ sql: 'SELECT balance, transactions_history FROM users WHERE id = ?', args: [buyerId] });
        const user = userRes.rows[0];
        const newBalance = user.balance + parseFloat(amountToRefund);
        const history = JSON.parse(user.transactions_history || '[]');

        history.unshift({
            id: Date.now(),
            date: new Date().toLocaleDateString('es-PE'),
            description: `Reembolso: ${productName}`,
            amount: parseFloat(amountToRefund),
            type: 'credit',
            status: 'Devuelto' // 🟢 ESTADO SOLICITADO
        });

        await client.execute({ sql: 'UPDATE users SET balance = ?, transactions_history = ? WHERE id = ?', args: [newBalance, JSON.stringify(history), buyerId] });

        // 4. Restaurar Stock (Liberar)
        await client.execute({
            sql: `UPDATE product_stock SET is_sold = 0, sold_to_user_id = NULL, sold_at = NULL, client_name = NULL, client_phone = NULL WHERE id = ?`,
            args: [stockId]
        });
        await client.execute({ sql: `UPDATE products SET stock = stock + 1 WHERE id = ?`, args: [productId] });

        io.emit('transactionsUpdated'); // Notificar a todos
        res.status(200).json({ message: 'Reembolso exitoso.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error en reembolso.' });
    }
});

// 🔑 NUEVO ENDPOINT: Rechazar solicitud (Admin)
app.post('/admin/user/reject', async (req, res) => {
    const { userId } = req.body;
    const numericUserId = parseInt(userId);

    if (!numericUserId) return res.status(400).json({ message: 'ID requerido.' });

    try {
        // Revertimos a Usuario Estándar y lo aprobamos para que entre, pero sin rol de distribuidor
        await client.execute({
            sql: "UPDATE users SET role = 'Usuario', is_approved = 1 WHERE id = ?",
            args: [numericUserId]
        });

        io.emit('pendingUsersUpdated');

        // 🔥 NOTIFICACIÓN PERSONAL AL USUARIO (RECHAZADO)
        const targetSocketId = userSocketMap.get(numericUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit('applicationResult', { status: 'rejected' });
        }

        res.status(200).json({ message: 'Solicitud rechazada.' });
    } catch (error) {
        console.error('Error rejecting:', error);
        res.status(500).json({ message: 'Error al rechazar.' });
    }
});

// 🔑 ENDPOINT: Obtener usuarios referidos por un código
app.get('/admin/referrals/:referralCode', async (req, res) => {
    const { referralCode } = req.params;

    try {
        // 1. Encontrar el ID del usuario que posee este código
        const referrerResult = await client.execute({
            sql: 'SELECT id FROM users WHERE referral_code = ?',
            args: [referralCode]
        });

        if (referrerResult.rows.length === 0) {
            return res.status(404).json({ message: 'Código de referido no encontrado.' });
        }

        const referrerId = referrerResult.rows[0].id;

        // 2. Encontrar todos los usuarios referidos por ese ID
        const referredUsersResult = await client.execute({
            sql: 'SELECT id, username, email, created_at FROM users WHERE referred_by_user_id = ?',
            args: [referrerId]
        });

        const referredUsers = referredUsersResult.rows.map(user => ({
            id: user.id,
            username: user.username,
            email: user.email,
            registrationDate: new Date(user.created_at).toLocaleDateString('es-ES'),
        }));

        res.status(200).json(referredUsers);

    } catch (error) {
        console.error('Admin fetch referrals error:', error);
        res.status(500).json({ message: 'Error interno del servidor al obtener los referidos.' });
    }
});


// 🔑 ENDPOINT: Obtener todos los usuarios (Admin only)
app.get('/admin/users', async (req, res) => {
    try {
        // Seleccionamos los campos requeridos: ..., is_banned
        const result = await client.execute({
            sql: 'SELECT id, username, email, phone, referral_code, role, balance, discount_percentage, is_banned FROM users WHERE is_approved = 1', // Solo usuarios APROBADOS
            args: []
        });

        const users = result.rows.map(user => ({
            id: user.id,
            username: user.username,
            email: user.email,
            phone: user.phone || 'N/A',
            referralCode: user.referral_code || 'N/A',
            role: user.role,
            balance: user.balance,
            discountPercentage: user.discount_percentage || 0,
            isBanned: user.is_banned === 1,
        }));

        res.status(200).json(users);

    } catch (error) {
        console.error('Admin user fetch error:', error);
        res.status(500).json({ message: 'Error interno del servidor al obtener la lista de usuarios.' });
    }
});


// 🔑 NUEVO ENDPOINT: Banear/Desbanear usuario (Admin only)
app.post('/admin/user/toggle-ban', async (req, res) => {
    const { userId, banStatus } = req.body; // banStatus: 1 (Ban) or 0 (Unban)
    const numericUserId = parseInt(userId);

    if (!numericUserId || banStatus === undefined || (banStatus !== 0 && banStatus !== 1)) {
        return res.status(400).json({ message: 'ID de usuario y estado de baneo válidos son requeridos (0 o 1).' });
    }

    try {
        // 1. Actualizar el estado de baneo en la DB
        await client.execute({
            sql: 'UPDATE users SET is_banned = ? WHERE id = ?',
            args: [banStatus, numericUserId]
        });

        const action = banStatus === 1 ? 'baneada' : 'desbaneada';
        const message = `Cuenta ${action} exitosamente.`;

        // 2. Notificación en tiempo real al usuario afectado
        const targetSocketId = userSocketMap.get(numericUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit('userBanStatusUpdate', {
                isBanned: banStatus === 1,
                message: banStatus === 1
                    ? '🚨 ¡Tu cuenta ha sido suspendida por actividad sospechosa o violación de términos!'
                    : '✅ ¡Tu cuenta ha sido reactivada! Puedes volver a iniciar sesión.',
            });
            console.log(`Emitted ban status update (${action}) to user ${numericUserId}`);
        }

        // 3. Notificación global para actualizar la tabla de Admin
        io.emit('usersUpdated');

        res.status(200).json({ message, isBanned: banStatus === 1 });

    } catch (error) {
        console.error('Admin toggle ban error:', error);
        res.status(500).json({ message: 'Error interno del servidor al cambiar el estado de baneo.' });
    }
});


// 🔑 NUEVO ENDPOINT: Actualizar detalles del usuario (Admin only)
app.post('/admin/user/update', async (req, res) => {
    const { userId, balanceChange, newRole, discountPercentage } = req.body;

    if (!userId) {
        return res.status(400).json({ message: 'ID de usuario es requerido.' });
    }

    try {
        // 1. Obtener el saldo actual
        const userResult = await client.execute({
            sql: 'SELECT balance FROM users WHERE id = ?',
            args: [userId]
        });

        if (userResult.rows.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        const currentBalance = userResult.rows[0].balance;
        let updatedBalance = currentBalance;

        // 2. Calcular nuevo saldo si se proporciona balanceChange
        let balanceUpdateApplied = false;
        if (balanceChange !== undefined && balanceChange !== null) {
            const change = parseFloat(balanceChange);
            if (!isNaN(change)) {
                updatedBalance = parseFloat((currentBalance + change).toFixed(2));
                balanceUpdateApplied = true;
            }
        }

        // 3. Determinar el nuevo rol (si se proporciona)
        let roleToUpdate = newRole;
        let roleUpdateApplied = false;
        if (roleToUpdate) {
            if (roleToUpdate !== 'Usuario' && roleToUpdate !== 'Premium' && roleToUpdate !== 'Admin' && roleToUpdate !== 'distribuidor' && roleToUpdate !== 'proveedor') {
                return res.status(400).json({ message: 'Rol inválido.' });
            }
            roleUpdateApplied = true;
        }

        // 4. Determinar el nuevo descuento (si se proporciona)
        let discountToUpdate = discountPercentage;
        let discountUpdateApplied = false;
        if (discountToUpdate !== undefined && discountToUpdate !== null) {
            const discount = parseInt(discountToUpdate);
            if (isNaN(discount) || discount < 0 || discount > 100) {
                return res.status(400).json({ message: 'Porcentaje de descuento inválido.' });
            }
            discountToUpdate = discount;
            discountUpdateApplied = true;
        }


        // 5. Construir la consulta de actualización dinámicamente
        const updates = [];
        const args = [];

        if (balanceUpdateApplied) {
            updates.push('balance = ?');
            args.push(updatedBalance);
        }
        if (roleUpdateApplied) {
            updates.push('role = ?');
            args.push(roleToUpdate);
        }
        if (discountUpdateApplied) {
            updates.push('discount_percentage = ?');
            args.push(discountToUpdate);
        }

        if (updates.length === 0) {
            return res.status(400).json({ message: 'No se proporcionaron campos para actualizar.' });
        }

        const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
        args.push(userId);

        await client.execute({ sql, args });

        io.emit('usersUpdated');

        res.status(200).json({
            message: 'Usuario actualizado exitosamente.',
            updatedBalance,
            updatedRole: roleToUpdate,
            updatedDiscount: discountToUpdate
        });

    } catch (error) {
        console.error('Admin user update error:', error);
        res.status(500).json({ message: 'Error interno del servidor al actualizar el usuario.' });
    }
});

// 🔑 ENDPOINT: Obtener todas las transacciones de todos los usuarios
app.get('/admin/transactions', async (req, res) => {
    try {
        const result = await client.execute('SELECT id, username, transactions_history FROM users');

        const allTransactions = result.rows.flatMap(user => {
            const userTransactions = JSON.parse(user.transactions_history || '[]');
            return userTransactions.map(tx => ({
                ...tx,
                userId: user.id,
                username: user.username,
            }));
        });

        res.status(200).json(allTransactions);

    } catch (error) {
        console.error('Admin fetch transactions error:', error);
        res.status(500).json({ message: 'Error al obtener las transacciones.' });
    }
});

// 🔑 ENDPOINT: Aprobar una transacción (Comisión SOLO en la 1ra recarga)
// 🔑 ENDPOINT: Aprobar una transacción (Comisión 5% o 10% en 1ra recarga)
app.post('/admin/transaction/approve', async (req, res) => {
    const { userId, transactionId } = req.body;
    const numericUserId = parseInt(userId);

    try {
        // 1. Obtener datos del usuario
        const userResult = await client.execute({
            sql: 'SELECT transactions_history, balance, username, referred_by_user_id FROM users WHERE id = ?',
            args: [userId]
        });
        if (userResult.rows.length === 0) return res.status(404).json({ message: 'Usuario no encontrado.' });

        const user = userResult.rows[0];
        let history = JSON.parse(user.transactions_history || '[]');
        const balance = user.balance;
        const referrerId = user.referred_by_user_id;
        const username = user.username;

        // 🔍 VERIFICACIÓN: ¿Es la primera recarga?
        const hasPreviousRecharges = history.some(tx => tx.status === 'Completada' && tx.type === 'credit');
        const isFirstRecharge = !hasPreviousRecharges;

        let transactionFound = false;
        let amountToAdd = 0;

        // 2. Actualizar la transacción actual (de Pendiente a Completada)
        const updatedHistory = history.map(tx => {
            if (tx.id === transactionId && tx.status === 'Pendiente') {
                transactionFound = true;
                amountToAdd = tx.amount;
                return { ...tx, status: 'Completada' };
            }
            return tx;
        });

        if (!transactionFound) return res.status(404).json({ message: 'Transacción no encontrada o ya procesada.' });

        const newBalance = balance + amountToAdd;

        // 3. Guardar cambios del USUARIO
        await client.execute({
            sql: 'UPDATE users SET transactions_history = ?, balance = ? WHERE id = ?',
            args: [JSON.stringify(updatedHistory), newBalance, userId]
        });

        // ---------------------------------------------------------
        // 💰 4. Lógica de Comisión (SOLO SI ES LA PRIMERA RECARGA)
        // ---------------------------------------------------------
        if (referrerId && isFirstRecharge) {

            // A. Obtener datos del referente para saber su ROL
            const referrerResult = await client.execute({
                sql: 'SELECT transactions_history, balance, role FROM users WHERE id = ?',
                args: [referrerId]
            });

            if (referrerResult.rows.length > 0) {
                const referrer = referrerResult.rows[0];
                const referrerBalance = referrer.balance;
                const referrerHistory = JSON.parse(referrer.transactions_history || '[]');

                // B. Determinar Porcentaje (10% Premium, 5% Estándar)
                // 🟢 LÓGICA MODIFICADA AQUÍ
                const isPremiumReferrer = referrer.role === 'Distribuidor Premium';
                const commissionRate = isPremiumReferrer ? 0.10 : 0.05;

                const commission = parseFloat((amountToAdd * commissionRate).toFixed(2));

                if (commission > 0) {
                    const commissionTx = {
                        id: Date.now() + 1,
                        date: new Date().toLocaleDateString('es-PE', {
                            year: 'numeric', month: '2-digit', day: '2-digit',
                            hour: '2-digit', minute: '2-digit'
                        }),
                        // Mensaje personalizado según el porcentaje
                        description: `Comisión ${commissionRate * 100}% por 1ra recarga de ${username}`,
                        amount: commission,
                        type: 'credit',
                        status: 'Completada',
                        isCommission: true,
                        sourceUser: username,
                        originalAmount: amountToAdd
                    };

                    const newReferrerBalance = referrerBalance + commission;
                    const newReferrerHistory = [commissionTx, ...referrerHistory];

                    await client.execute({
                        sql: 'UPDATE users SET transactions_history = ?, balance = ? WHERE id = ?',
                        args: [JSON.stringify(newReferrerHistory), newReferrerBalance, referrerId]
                    });

                    // Notificar al distribuidor
                    const referrerSocketId = userSocketMap.get(referrerId);
                    if (referrerSocketId) {
                        io.to(referrerSocketId).emit('transactionApproved', {
                            message: `¡Ganaste $${commission.toFixed(2)}! Comisión del ${commissionRate * 100}% por la primera recarga de tu referido ${username}.`,
                        });
                    }
                    console.log(`Comisión de ${commissionRate * 100}% asignada al distribuidor ${referrerId}`);
                }
            }
        }
        // ---------------------------------------------------------

        // ... (Resto del código: notificar usuario y admin)
        const targetSocketId = userSocketMap.get(numericUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit('transactionApproved', {
                transactionId,
                amount: amountToAdd,
                message: `¡Tu recarga de $${amountToAdd.toFixed(2)} ha sido aprobada!`,
            });
        }

        io.emit('transactionsUpdated');
        io.emit('usersUpdated');

        res.status(200).json({ message: 'Transacción aprobada.' });
    } catch (error) {
        console.error('Approve transaction error:', error);
        res.status(500).json({ message: 'Error al aprobar.' });
    }
});

// 🔑 ENDPOINT: Rechazar una transacción
app.post('/admin/transaction/reject', async (req, res) => {
    const { userId, transactionId } = req.body;
    try {
        const userResult = await client.execute({
            sql: 'SELECT transactions_history FROM users WHERE id = ?',
            args: [userId]
        });
        if (userResult.rows.length === 0) return res.status(404).json({ message: 'Usuario no encontrado.' });

        let history = JSON.parse(userResult.rows[0].transactions_history || '[]');
        let transactionFound = false;

        const updatedHistory = history.map(tx => {
            if (tx.id === transactionId && tx.status === 'Pendiente') {
                transactionFound = true;
                return { ...tx, status: 'Rechazada' };
            }
            return tx;
        });

        if (!transactionFound) return res.status(404).json({ message: 'Transacción no encontrada o ya procesada.' });

        await client.execute({
            sql: 'UPDATE users SET transactions_history = ? WHERE id = ?',
            args: [JSON.stringify(updatedHistory), userId]
        });

        io.emit('transactionsUpdated');

        res.status(200).json({ message: 'Transacción rechazada.' });
    } catch (error) {
        console.error('Reject transaction error:', error);
        res.status(500).json({ message: 'Error al rechazar la transacción.' });
    }
});


// --- Transaction Management Routes ---

// 🔑 NUEVO ENDPOINT: Registrar una nueva transacción
app.post('/transaction/record', async (req, res) => {
    const { userId, transaction } = req.body;

    if (!userId || !transaction) {
        return res.status(400).json({ message: 'ID de usuario y datos de transacción son requeridos.' });
    }

    try {
        // 1. Obtener el historial de transacciones actual
        const result = await client.execute({
            sql: 'SELECT transactions_history FROM users WHERE id = ?',
            args: [userId]
        });

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        // 2. Actualizar el historial
        const currentHistory = JSON.parse(result.rows[0].transactions_history || '[]');
        const updatedHistory = [transaction, ...currentHistory]; // Añadir al principio

        // 3. Guardar el historial actualizado en la DB
        await client.execute({
            sql: 'UPDATE users SET transactions_history = ? WHERE id = ?',
            args: [JSON.stringify(updatedHistory), userId]
        });

        // CRÍTICO: Emitir evento global para notificar al Admin
        io.emit('transactionsUpdated');

        res.status(200).json({ message: 'Transacción registrada exitosamente.' });

    } catch (error) {
        console.error('Transaction record error:', error);
        res.status(500).json({ message: 'Error interno del servidor al registrar la transacción.' });
    }
});

// 🔑 NUEVO ENDPOINT: Cancelar una transacción existente
app.post('/transaction/cancel', async (req, res) => {
    const { userId, transactionId } = req.body;

    if (!userId || !transactionId) {
        return res.status(400).json({ message: 'ID de usuario y ID de transacción son requeridos.' });
    }

    try {
        // 1. Obtener el historial actual
        const result = await client.execute({
            sql: 'SELECT transactions_history FROM users WHERE id = ?',
            args: [userId]
        });

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        let currentHistory = JSON.parse(result.rows[0].transactions_history || '[]');

        // 2. Buscar la transacción y verificar su estado
        const transactionToCancel = currentHistory.find(tx => tx.id === transactionId);

        if (!transactionToCancel) {
            return res.status(404).json({ message: 'Transacción no encontrada en el historial.' });
        }

        // CRÍTICO: Solo permitir cancelación si está Pendiente
        if (transactionToCancel.status !== 'Pendiente') {
            return res.status(400).json({ message: `La transacción ya está en estado: ${transactionToCancel.status}. No puede ser cancelada.` });
        }

        // 3. Actualizar el estado a 'Cancelada'
        const updatedHistory = currentHistory.map(tx => {
            if (tx.id === transactionId) {
                return { ...tx, status: 'Cancelada' }; // Cambiar estado
            }
            return tx;
        });

        // 4. Guardar el historial actualizado
        await client.execute({
            sql: 'UPDATE users SET transactions_history = ? WHERE id = ?',
            args: [JSON.stringify(updatedHistory), userId]
        });

        // NUEVO: Emitir evento global para actualizar tablas de Admin (ya que una pendiente fue cancelada)
        io.emit('transactionsUpdated');


        res.status(200).json({ message: 'Transacción cancelada exitosamente.' });

    } catch (error) {
        console.error('Transaction cancel error:', error);
        res.status(500).json({ message: 'Error interno del servidor al cancelar la transacción.' });
    }
});


// 🔑 ENDPOINT ACTUALIZADO: Aplicar para ser distribuidor (Dinámico)
app.post('/user/apply-supplier', async (req, res) => {
    const { userId, referralCode } = req.body;
    const numericUserId = parseInt(userId);
    const SUPPLIER_COST = 7.50; // Costo del rango

    if (!numericUserId || !referralCode) {
        return res.status(400).json({ message: 'Datos incompletos.' });
    }

    // Normalizar código
    const normalizedCode = referralCode.toUpperCase();
    let referrerId = null;

    try {
        // 1. Validar el código de referido
        if (normalizedCode === 'BLD231') {
            referrerId = null; // Código del sistema
        } else {
            const referrerResult = await client.execute({
                sql: "SELECT id FROM users WHERE referral_code = ?",
                args: [normalizedCode]
            });

            if (referrerResult.rows.length === 0) {
                return res.status(400).json({ message: 'Código de referido no existe.' });
            }
            referrerId = referrerResult.rows[0].id;

            if (referrerId === numericUserId) {
                return res.status(400).json({ message: 'No puedes usar tu propio código.' });
            }
        }

        // 2. Verificar Saldo del Usuario
        const userResult = await client.execute({
            sql: "SELECT balance, transactions_history, username FROM users WHERE id = ?",
            args: [numericUserId]
        });

        if (userResult.rows.length === 0) return res.status(404).json({ message: 'Usuario no encontrado.' });

        const user = userResult.rows[0];
        const currentBalance = user.balance;

        if (currentBalance < SUPPLIER_COST) {
            return res.status(400).json({ message: `Saldo insuficiente. Necesitas $${SUPPLIER_COST.toFixed(2)}` });
        }

        // 3. Procesar el Pago (Restar saldo y agregar transacción)
        const newBalance = currentBalance - SUPPLIER_COST;
        const currentHistory = JSON.parse(user.transactions_history || '[]');

        const purchaseTx = {
            id: Date.now(),
            date: new Date().toLocaleDateString('es-PE'),
            description: 'Compra Rango Distribuidor',
            amount: SUPPLIER_COST,
            type: 'debit',
            status: 'Completada',
            details: {
                productName: 'Rango Distribuidor',
                platform: 'MeluStreaming',
                planType: 'Membresía',
                provider: 'Sistema',
                cost: SUPPLIER_COST,
                purchaseDate: new Date().toLocaleDateString('es-PE')
            }
        };

        const updatedHistory = [purchaseTx, ...currentHistory];

        // 4. Actualizar Usuario: Saldo, Historial y Estado Pendiente
        await client.execute({
            sql: "UPDATE users SET balance = ?, transactions_history = ?, role = 'Pending', is_approved = 0, referred_by_user_id = ? WHERE id = ?",
            args: [newBalance, JSON.stringify(updatedHistory), referrerId, numericUserId]
        });

        // Notificar cambios
        io.emit('pendingUsersUpdated'); // Al admin
        io.emit('usersUpdated'); // A la tabla de usuarios

        // Notificar al propio usuario (saldo actualizado)
        const targetSocketId = userSocketMap.get(numericUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit('transactionApproved', {
                message: `¡Pago exitoso! Solicitud enviada.`,
            });
        }

        res.status(200).json({ message: 'Solicitud y pago procesados exitosamente.' });

    } catch (error) {
        console.error('Error applying for supplier:', error);
        res.status(500).json({ message: 'Error interno al procesar la solicitud.' });
    }
});

// 🔑 NUEVO ENDPOINT: Cancelar solicitud de distribuidor (Restaurar a Usuario)
app.post('/user/cancel-supplier-application', async (req, res) => {
    const { userId } = req.body;
    const numericUserId = parseInt(userId);

    if (!numericUserId) {
        return res.status(400).json({ message: 'ID de usuario requerido.' });
    }

    try {
        // Revertimos el rol a 'Usuario' y lo aprobamos automáticamente (is_approved = 1)
        // Esto lo sacará inmediatamente de la PendingUserTable
        await client.execute({
            sql: "UPDATE users SET role = 'Usuario', is_approved = 1 WHERE id = ?",
            args: [numericUserId]
        });

        // 🔥 CRÍTICO: Emitir evento para limpiar la tabla del admin en tiempo real
        io.emit('pendingUsersUpdated');

        res.status(200).json({ message: 'Solicitud cancelada correctamente.' });

    } catch (error) {
        console.error('Error cancelling supplier application:', error);
        res.status(500).json({ message: 'Error al cancelar la solicitud.' });
    }
});


// 🔑 NUEVO ENDPOINT: Deducir saldo y registrar pago de publicación
// 🔑 ENDPOINT MODIFICADO: Deducir saldo y registrar pago de publicación (Simulación)
app.post('/user/deduct-balance-and-record-publication', async (req, res) => {
    // Recibe userId, newBalance (el saldo después de la deducción), y la transacción completa.
    const { userId, newBalance, transaction, productId, months } = req.body;
    const numericUserId = parseInt(userId);
    const numericNewBalance = parseFloat(newBalance);
    const numericMonths = parseInt(months);
    const numericProductId = parseInt(productId);

    if (!numericUserId || isNaN(numericNewBalance) || !transaction || isNaN(numericProductId) || isNaN(numericMonths) || numericMonths < 1) {
        return res.status(400).json({ message: 'Datos de pago de publicación incompletos o inválidos.' });
    }

    try {
        // 1. Obtener datos del usuario y del producto
        const userResult = await client.execute({
            sql: 'SELECT transactions_history FROM users WHERE id = ?',
            args: [numericUserId]
        });

        const productResult = await client.execute({
            sql: 'SELECT id, stock, duration, delivery, creator_user_id, product_details, instructions FROM products WHERE name = ? AND platform = ? LIMIT 1',
            args: [productName, platform]
        });

        if (userResult.rows.length === 0 || productResult.rows.length === 0) {
            return res.status(404).json({ message: 'Usuario o Producto no encontrado.' });
        }

        const currentEndDateString = productResult.rows[0].publication_end_date;

        // 2. Determinar la fecha de inicio del nuevo periodo (LÓGICA DE RENOVACIÓN)
        let startDate = new Date();

        if (currentEndDateString) {
            const existingEndDate = new Date(currentEndDateString);
            const now = new Date();

            // Si la fecha de expiración existente está en el FUTURO (es válida),
            // el nuevo periodo empieza DESPUÉS de esa fecha.
            if (existingEndDate.getTime() > now.getTime()) {
                startDate = existingEndDate;
            }
            // Si está en el pasado o ahora, el nuevo periodo empieza desde AHORA (startDate sigue siendo new Date()).
        }

        // 3. Calcular la nueva fecha de finalización
        // Creamos un nuevo objeto Date para evitar modificar in-place la fecha de expiración si la usamos como base.
        let newEndDate = new Date(startDate.getTime());
        newEndDate.setMonth(newEndDate.getMonth() + numericMonths);

        // Formato DATETIME compatible con SQLite: YYYY-MM-DD HH:MM:SS
        const formattedEndDate = newEndDate.toISOString().replace('T', ' ').substring(0, 19);

        // 4. Actualizar Balance y Historial del Usuario (lógica existente)
        const currentHistory = JSON.parse(userResult.rows[0].transactions_history || '[]');
        const updatedHistory = [transaction, ...currentHistory];

        await client.execute({
            sql: 'UPDATE users SET balance = ?, transactions_history = ? WHERE id = ?',
            args: [numericNewBalance, JSON.stringify(updatedHistory), numericUserId]
        });

        // 5. ACTUALIZAR ESTADO DE PUBLICACIÓN DEL PRODUCTO con la nueva fecha
        await client.execute({
            sql: `UPDATE products SET 
                  is_published = 1, 
                  publication_end_date = ? 
                  WHERE id = ? AND creator_user_id = ?`,
            args: [formattedEndDate, numericProductId, numericUserId]
        });

        console.log(`Product ${productId} published/renewed by user ${userId} for ${numericMonths} months, until ${formattedEndDate}.`);

        // 6. Notificar a los clientes
        io.emit('transactionsUpdated');
        io.emit('usersUpdated');
        io.emit('productsUpdated');

        // 7. Devolver respuesta JSON esperada por el frontend
        res.status(200).json({
            message: 'Pago de publicación procesado exitosamente.',
            newBalance: numericNewBalance.toFixed(2),
        });

    } catch (error) {
        console.error('Publication payment API error:', error);
        res.status(500).json({ message: 'Error interno del servidor al procesar el pago de publicación.' });
    }
});
// 🔑 NUEVO ENDPOINT: Registrar nombre y teléfono del cliente final (POST-ENTREGA)
// 🔑 NUEVO ENDPOINT: Registrar nombre y teléfono del cliente final (POST-ENTREGA)

app.post('/user/delivery-confirmation', async (req, res) => {
    const { stockItemIds, clientName, clientPhone } = req.body;

    if (!stockItemIds || !Array.isArray(stockItemIds) || stockItemIds.length === 0 || !clientName || !clientPhone) {
        return res.status(400).json({ message: 'Datos de entrega incompletos o inválidos.' });
    }

    // Aseguramos que los IDs sean enteros y evitamos inyección
    const validIds = stockItemIds.map(id => parseInt(id)).filter(id => !isNaN(id));
    if (validIds.length !== stockItemIds.length) {
        return res.status(400).json({ message: 'IDs de stock inválidos.' });
    }
    const idsString = validIds.join(',');

    try {
        // 1. Actualizar las filas de stock con el nombre y teléfono del cliente
        await client.execute({
            sql: `UPDATE product_stock SET client_name = ?, client_phone = ? WHERE id IN (${idsString})`,
            args: [clientName, clientPhone]
        });

        res.status(200).json({ message: 'Datos de cliente registrados exitosamente.' });
    } catch (error) {
        console.error('Delivery confirmation error:', error);
        res.status(500).json({ message: 'Error al registrar los datos del cliente.' });
    }
});

app.post('/user/update-client-delivery', async (req, res) => {
    const { stockId, clientName, clientPhone } = req.body;
    const numericStockId = parseInt(stockId);

    if (!numericStockId || !clientName || !clientPhone) {
        return res.status(400).json({ message: 'Datos de cliente incompletos o ID de stock inválido.' });
    }

    try {
        // Actualizamos la fila de stock con los nuevos datos del cliente
        await client.execute({
            sql: `UPDATE product_stock SET client_name = ?, client_phone = ? WHERE id = ?`,
            args: [clientName, clientPhone, numericStockId]
        });

        // Notificar al sistema para que refresque las tablas (Admin y Compras)
        io.emit('transactionsUpdated');

        res.status(200).json({ message: 'Datos del cliente actualizados exitosamente.' });
    } catch (error) {
        console.error('Update client delivery error:', error);
        res.status(500).json({ message: 'Error al actualizar los datos del cliente.' });
    }
});

// Register User
app.post('/register', async (req, res) => {
    const { username, email, phone, password, referralCodeUsed } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ message: 'Todos los campos son obligatorios.' });
    }

    const SPECIAL_REFERRAL_CODE = 'BLD231';

    let referrerId = null;
    let personalReferral = null;
    let defaultRole = 'Usuario';
    let defaultIsApproved = 1;

    if (referralCodeUsed && referralCodeUsed.toUpperCase() === SPECIAL_REFERRAL_CODE) {
        defaultRole = 'Pending';
        defaultIsApproved = 0;
    }

    try {
        const existingUser = await client.execute({
            sql: 'SELECT id FROM users WHERE email = ? OR username = ?',
            args: [email, username]
        });

        if (existingUser.rows.length > 0) {
            return res.status(409).json({ message: 'El usuario o correo electrónico ya está registrado.' });
        }

        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);

        const defaultBalance = 0.00;
        const defaultDiscount = 0;
        const defaultIsBanned = 0;

        await client.execute({
            sql: `INSERT INTO users (username, email, phone, password_hash, referral_code, role, transactions_history, balance, discount_percentage, is_banned, referred_by_user_id, is_approved)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [username, email, phone, password_hash, personalReferral, defaultRole, '[]', defaultBalance, defaultDiscount, defaultIsBanned, referrerId, defaultIsApproved]
        });

        const newUserResult = await client.execute({
            sql: 'SELECT id, username, email, role FROM users WHERE email = ?',
            args: [email]
        });
        const newUser = newUserResult.rows[0];

        if (defaultIsApproved === 0) {
            io.emit('pendingUsersUpdated');
            return res.status(201).json({
                message: 'Solicitud de Distribuidor registrada exitosamente. Esperando aprobación del administrador.',
                user: {
                    id: newUser.id,
                    username: newUser.username,
                    email: newUser.email,
                    role: newUser.role,
                    isApproved: false
                }
            });
        }


        res.status(201).json({
            message: 'Registro exitoso. Iniciando sesión automáticamente.',
            user: {
                id: newUser.id,
                username: newUser.username,
                email: newUser.email,
                role: newUser.role,
                isApproved: true
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Error interno del servidor durante el registro.' });
    }
});

// Login User
// Login User
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Correo electrónico y contraseña son obligatorios.' });
    }

    try {
        // 🟢 ACTUALIZADO: Se añade premium_expires_at a la consulta
        const result = await client.execute({
            sql: 'SELECT id, username, email, password_hash, role, is_banned, is_approved, premium_expires_at FROM users WHERE email = ?',
            args: [email]
        });

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        let user = result.rows[0];

        if (user.is_approved === 0) {
            return res.status(403).json({ message: 'Tu cuenta está pendiente de aprobación por el administrador.' });
        }

        if (user.is_banned === 1) {
            return res.status(403).json({ message: 'Tu cuenta ha sido suspendida. Contacta a soporte.' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) {
            return res.status(401).json({ message: 'Credenciales inválidas.' });
        }

        // 🟢 LÓGICA NUEVA: Verificar si el premium ha expirado
        const currentRole = await checkAndExpirePremium(user);

        res.status(200).json({
            message: 'Inicio de sesión exitoso.',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: currentRole // Devuelve el rol actualizado (Usuario o Distribuidor Premium)
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Error interno del servidor durante el inicio de sesión.' });
    }
});

// 🔑 ENDPOINT CRÍTICO MODIFICADO: Procesar Compra (Devuelve stockId)
app.post('/user/purchase', async (req, res) => {
    const { userId, productName, amount, platform, type, provider, duration, terms, quantity = 1, delivery } = req.body;
    const numericUserId = parseInt(userId);
    const numericAmount = parseFloat(amount);
    const numericQty = parseInt(quantity);

    if (!numericUserId || !productName || isNaN(numericAmount) || numericQty < 1) {
        return res.status(400).json({ message: 'Datos incompletos.' });
    }

    try {
        // 1. Verificar Saldo
        const userResult = await client.execute({ sql: 'SELECT balance, transactions_history FROM users WHERE id = ?', args: [numericUserId] });
        if (userResult.rows.length === 0) return res.status(404).json({ message: 'Usuario no encontrado.' });
        const user = userResult.rows[0];
        if (user.balance < numericAmount) return res.status(400).json({ message: 'Saldo insuficiente.' });

        // 2. Buscar Producto
        const productResult = await client.execute({
            sql: 'SELECT id, stock, duration, delivery, creator_user_id FROM products WHERE name = ? AND platform = ? LIMIT 1',
            args: [productName, platform]
        });
        if (productResult.rows.length === 0) return res.status(404).json({ message: 'Producto no encontrado.' });
        const product = productResult.rows[0];
        const productId = product.id;

        // Verificar si es "A pedido"
        const isOrderRequest = (delivery === 'A pedido') || (product.delivery === 'A pedido');

        if (!isOrderRequest && product.stock < numericQty) {
            return res.status(409).json({ message: `Stock insuficiente. Solo quedan ${product.stock} unidades.` });
        }

        let credentialsList = [];

        // 3. ASIGNAR STOCK (SOLO SI NO ES "A PEDIDO")
        if (!isOrderRequest) {
            const stockRes = await client.execute({
                sql: `UPDATE product_stock SET is_sold = 1, sold_to_user_id = ?, sold_at = CURRENT_TIMESTAMP WHERE id IN (SELECT id FROM product_stock WHERE product_id = ? AND is_sold = 0 LIMIT ?) RETURNING id, data`,
                args: [numericUserId, productId, numericQty]
            });
            credentialsList = stockRes.rows.map(row => ({ stockId: row.id, ...JSON.parse(row.data) }));

            // Actualizar contador de stock
            await client.execute({ sql: 'UPDATE products SET stock = ? WHERE id = ?', args: [product.stock - numericQty, productId] });
        }

        // 4. OBTENER DATOS DEL PROVEEDOR (Para el botón de WhatsApp del comprador)
        const providerResult = await client.execute({
            sql: 'SELECT phone, username FROM users WHERE id = ?',
            args: [product.creator_user_id]
        });
        const providerData = providerResult.rows[0];
        const providerPhone = providerData ? providerData.phone : null;

        // 5. Guardar Transacción (Historial del Comprador)
        const newBalance = user.balance - numericAmount;
        const purchaseDate = new Date();
        const expDate = new Date(purchaseDate.getTime() + (parseInt(duration) || 30) * 24 * 60 * 60 * 1000);
        const uniqueId = Math.random().toString(36).substring(2, 8).toUpperCase();
        const transactionId = `#ORD-${uniqueId}`; // ID de Compra

        const newTransaction = {
            id: transactionId,
            date: purchaseDate.toLocaleDateString('es-PE'),
            description: `Compra de ${productName} (${numericQty}x)`,
            amount: numericAmount,
            type: 'debit',
            status: 'Completada',
            details: {
                productName, platform, planType: type,
                provider: providerData ? providerData.username : provider,
                duration, terms, cost: numericAmount,
                fullCredentials: credentialsList,
                purchaseDate: purchaseDate.toLocaleDateString('es-PE'),
                expirationDate: expDate.toLocaleDateString('es-PE'),
                delivery: isOrderRequest ? 'A pedido' : 'Autoentrega',
                providerPhone: providerPhone,
                quantity: numericQty,// 🟢 NUEVO: Guardamos la cantidad
                productDetails: product.product_details,
                instructions: product.instructions
            }
        };

        // 🟢 6. SI ES "A PEDIDO", GUARDAR EN LA TABLA 'ORDERS' PARA EL PROVEEDOR
        if (isOrderRequest) {
            await client.execute({
                sql: `INSERT INTO orders (
                    purchase_id, buyer_user_id, provider_user_id, product_id, 
                    quantity, total_price, status
                ) VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
                args: [transactionId, numericUserId, product.creator_user_id, productId, numericQty, numericAmount]
            });
            io.emit('ordersUpdated'); // Notificar al panel del proveedor
        }

        // Guardar historial usuario
        const currentHistory = JSON.parse(user.transactions_history || '[]');
        const updatedHistory = [newTransaction, ...currentHistory];

        await client.execute({
            sql: 'UPDATE users SET balance = ?, transactions_history = ? WHERE id = ?',
            args: [newBalance, JSON.stringify(updatedHistory), numericUserId]
        });

        io.emit('transactionsUpdated');
        if (!isOrderRequest) io.emit('productsUpdated');

        const targetSocketId = userSocketMap.get(numericUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit('transactionApproved', {
                transactionId: newTransaction.id,
                amount: numericAmount,
                message: `¡Tu compra de ${productName} ha sido completada!`,
            });
        }

        res.status(200).json({
            message: 'Compra realizada.',
            newBalance: newBalance.toFixed(2),
            credentials: credentialsList,
            purchaseDate: newTransaction.details.purchaseDate,
            expirationDate: newTransaction.details.expirationDate,
        });

    } catch (error) {
        console.error('Purchase error:', error);
        res.status(500).json({ message: 'Error interno.' });
    }
});

// 🔑 NUEVO ENDPOINT: Comprar/Renovar Membresía Premium
// 🔑 NUEVO ENDPOINT: Comprar/Renovar Membresía Premium
app.post('/user/upgrade-to-premium', async (req, res) => {
    const { userId, amount, months } = req.body;
    const numericUserId = parseInt(userId);
    const numericAmount = parseFloat(amount);
    const numericMonths = parseInt(months);

    if (!numericUserId || isNaN(numericAmount) || isNaN(numericMonths) || numericMonths < 1) {
        return res.status(400).json({ message: 'Datos inválidos.' });
    }

    try {
        // 1. Obtener usuario
        const userResult = await client.execute({
            sql: 'SELECT balance, role, premium_expires_at, transactions_history FROM users WHERE id = ?',
            args: [numericUserId]
        });

        if (userResult.rows.length === 0) return res.status(404).json({ message: 'Usuario no encontrado.' });
        const user = userResult.rows[0];

        // 2. Verificar Saldo
        if (user.balance < numericAmount) {
            return res.status(400).json({ message: 'Saldo insuficiente para adquirir Premium.' });
        }

        // 3. Calcular Nueva Fecha de Expiración (Igual que antes)
        let newExpirationDate;
        const now = new Date();

        if (user.role === 'Distribuidor Premium' && user.premium_expires_at) {
            const currentExpiry = new Date(user.premium_expires_at);
            if (currentExpiry > now) {
                newExpirationDate = new Date(currentExpiry);
                newExpirationDate.setMonth(newExpirationDate.getMonth() + numericMonths);
            } else {
                newExpirationDate = new Date();
                newExpirationDate.setMonth(newExpirationDate.getMonth() + numericMonths);
            }
        } else {
            newExpirationDate = new Date();
            newExpirationDate.setMonth(newExpirationDate.getMonth() + numericMonths);
        }

        const formattedExpiration = newExpirationDate.toISOString().replace('T', ' ').substring(0, 19);

        // 4. Registrar Transacción (CON DATOS COMPLETOS)
        const newBalance = user.balance - numericAmount;

        const transaction = {
            id: Date.now(), // ID numérico simple
            date: new Date().toLocaleDateString('es-PE'),
            description: `Compra Membresía Distribuidor Premium (${numericMonths} mes${numericMonths > 1 ? 'es' : ''})`,
            amount: numericAmount,
            type: 'debit',
            status: 'Completada',
            details: {
                type: 'premium_upgrade',
                productName: 'Membresía Distribuidor Premium', // 🟢 Agregado para la tabla
                platform: 'MeluStreaming', // 🟢 Agregado
                planType: `${numericMonths} Mes(es)`, // 🟢 Agregado
                provider: 'Sistema', // 🟢 Agregado
                terms: 'Acceso a precios especiales y comisiones.', // 🟢 Agregado
                months: numericMonths,
                expirationDate: formattedExpiration,
                purchaseDate: new Date().toLocaleDateString('es-PE'), // 🟢 Agregado
                cost: numericAmount // 🟢 CRÍTICO: Agregado el costo para que no falle el .toFixed(2)
            }
        };

        const currentHistory = JSON.parse(user.transactions_history || '[]');
        const updatedHistory = [transaction, ...currentHistory];

        // 5. Actualizar Usuario en DB
        await client.execute({
            sql: `UPDATE users SET 
                  balance = ?, 
                  role = 'Distribuidor Premium', 
                  premium_expires_at = ?, 
                  transactions_history = ? 
                  WHERE id = ?`,
            args: [newBalance, formattedExpiration, JSON.stringify(updatedHistory), numericUserId]
        });

        // 6. Notificar
        io.emit('usersUpdated');

        res.status(200).json({
            message: '¡Membresía Premium activada!',
            newBalance: newBalance,
            newRole: 'Distribuidor Premium',
            expiresAt: formattedExpiration
        });

    } catch (error) {
        console.error('Premium upgrade error:', error);
        res.status(500).json({ message: 'Error al procesar la compra Premium.' });
    }
});

// 🔑 ENDPOINT: Estadísticas del Dashboard Admin
app.get('/admin/stats', async (req, res) => {
    try {
        // Obtenemos rol e historial de todos los usuarios
        const result = await client.execute('SELECT role, transactions_history FROM users');
        const users = result.rows;

        // 1. Estadísticas de Usuarios
        const totalUsers = users.length;
        const rolesCount = {
            'Usuario': 0,
            'distribuidor': 0,
            'Distribuidor Premium': 0,
            'proveedor': 0,
            'Admin': 0
        };

        // 2. Estadísticas de Recargas (Dinero)
        let recharges = {
            day: 0,
            week: 0,
            month: 0,
            year: 0,
            total: 0
        };

        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

        const currentDay = now.getDay(); // 0 (Domingo) - 6 (Sábado)
        const diff = now.getDate() - currentDay + (currentDay === 0 ? -6 : 1); // Ajuste al Lunes
        const startOfWeek = new Date(now.setDate(diff));
        startOfWeek.setHours(0, 0, 0, 0);
        const startOfWeekTime = startOfWeek.getTime();

        // Reset para mes/año
        const nowForMonth = new Date();
        const startOfMonth = new Date(nowForMonth.getFullYear(), nowForMonth.getMonth(), 1).getTime();
        const startOfYear = new Date(nowForMonth.getFullYear(), 0, 1).getTime();

        users.forEach(user => {
            // Conteo de Roles
            const r = user.role || 'Usuario';
            if (rolesCount[r] !== undefined) {
                rolesCount[r]++;
            } else {
                rolesCount[r] = (rolesCount[r] || 0) + 1;
            }

            // Cálculo de Recargas (Solo 'credit' y 'Completada')
            const history = JSON.parse(user.transactions_history || '[]');
            history.forEach(tx => {
                if (tx.type === 'credit' && tx.status === 'Completada') {
                    const amount = parseFloat(tx.amount);
                    // Usamos tx.id como timestamp
                    const txTime = typeof tx.id === 'number' ? tx.id : 0;

                    if (txTime > 0) {
                        recharges.total += amount;
                        if (txTime >= startOfYear) recharges.year += amount;
                        if (txTime >= startOfMonth) recharges.month += amount;
                        if (txTime >= startOfWeekTime) recharges.week += amount;
                        if (txTime >= startOfDay) recharges.day += amount;
                    }
                }
            });
        });

        res.status(200).json({
            totalUsers,
            rolesCount,
            recharges
        });

    } catch (error) {
        console.error('Admin stats error:', error);
        res.status(500).json({ message: 'Error al calcular estadísticas.' });
    }
});

// 🔑 ENDPOINT: Obtener productos para gestión ADMIN (Incluye etiquetas)
app.get('/admin/products-management', async (req, res) => {
    try {
        const result = await client.execute(`SELECT * FROM products ORDER BY created_at DESC`);

        const products = result.rows.map(p => ({
            id: p.id,
            name: p.name,
            platform: p.platform,
            stock: p.stock || 0,
            priceStandard: p.price_standard,
            imageUrl: p.image_url,
            isBestSeller: p.is_best_seller === 1,
            isOffer: p.is_offer === 1,
            isTrending: p.is_trending === 1, // Carrusel
            isPublished: p.is_published === 1
        }));

        res.status(200).json(products);
    } catch (error) {
        console.error('Admin products fetch error:', error);
        res.status(500).json({ message: 'Error al obtener productos.' });
    }
});

// 🔑 ENDPOINT: Actualizar etiquetas de un producto (Admin)

app.post('/product/update', async (req, res) => {
    const {
        id, name, platform, description, productDetails, instructions,
        isRenewable, delivery, duration, type,
        priceStandard, pricePremium, priceRenewalStandard, priceRenewalPremium,
        imageUrl, images, stockToAdd, credentials
    } = req.body;

    if (!id) return res.status(400).json({ message: 'ID de producto requerido.' });

    try {
        // 1. Actualizar datos del producto
        await client.execute({
            sql: `UPDATE products SET 
                name = ?, platform = ?, description = ?, product_details = ?, instructions = ?,
                is_renewable = ?, delivery = ?, duration = ?, type = ?,
                price_standard = ?, price_premium = ?, price_renewal_standard = ?, price_renewal_premium = ?,
                image_url = ?, images = ?
                WHERE id = ?`,
            args: [
                name, platform, description, productDetails, instructions,
                isRenewable ? 1 : 0, delivery, duration, type,
                priceStandard, pricePremium, priceRenewalStandard, priceRenewalPremium,
                imageUrl, JSON.stringify(images),
                id
            ]
        });

        // 2. Si hay stock NUEVO para añadir
        if (credentials && Array.isArray(credentials) && credentials.length > 0) {
            // Obtener el creador del producto para asignarle el stock
            const prodResult = await client.execute({ sql: "SELECT creator_user_id, stock FROM products WHERE id = ?", args: [id] });
            const creatorId = prodResult.rows[0]?.creator_user_id;
            const currentStock = prodResult.rows[0]?.stock || 0;

            if (creatorId) {
                // Insertar nuevas credenciales
                for (const item of credentials) {
                    await client.execute({
                        sql: `INSERT INTO product_stock (product_id, provider_user_id, data, is_sold) VALUES (?, ?, ?, 0)`,
                        args: [id, creatorId, JSON.stringify(item)]
                    });
                }

                // Actualizar contador de stock total
                const newStockTotal = currentStock + credentials.length;
                await client.execute({
                    sql: "UPDATE products SET stock = ? WHERE id = ?",
                    args: [newStockTotal, id]
                });
            }
        }

        io.emit('productsUpdated');
        res.status(200).json({ message: 'Producto actualizado correctamente.' });

    } catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({ message: 'Error al actualizar el producto.' });
    }
});




app.post('/admin/product/update-tags', async (req, res) => {
    const { productId, tags } = req.body; // tags: { isBestSeller, isOffer, isTrending }

    if (!productId || !tags) return res.status(400).json({ message: 'Datos incompletos.' });

    try {
        // Si se activa 'isTrending', verificar que no haya más de 4
        if (tags.isTrending) {
            const trendingCount = await client.execute("SELECT COUNT(*) as count FROM products WHERE is_trending = 1 AND id != ?", [productId]);
            if (trendingCount.rows[0].count >= 4) {
                return res.status(400).json({ message: 'Límite alcanzado: Máximo 4 productos en el Carrusel.' });
            }
        }

        await client.execute({
            sql: `UPDATE products SET is_best_seller = ?, is_offer = ?, is_trending = ? WHERE id = ?`,
            args: [
                tags.isBestSeller ? 1 : 0,
                tags.isOffer ? 1 : 0,
                tags.isTrending ? 1 : 0,
                productId
            ]
        });

        io.emit('productsUpdated'); // Actualizar Admin y Home
        res.status(200).json({ message: 'Etiquetas actualizadas.' });

    } catch (error) {
        console.error('Update tags error:', error);
        res.status(500).json({ message: 'Error al actualizar etiquetas.' });
    }
});

// 🔑 ENDPOINT: Eliminar producto (Admin)
app.post('/admin/product/delete', async (req, res) => {
    const { productId } = req.body;
    if (!productId) return res.status(400).json({ message: 'ID requerido.' });

    try {
        // 🟢 1. Eliminar pedidos asociados (CRÍTICO para productos "A pedido")
        // Esto soluciona el error 500 por restricción de llave foránea en la tabla 'orders'
        await client.execute({ sql: 'DELETE FROM orders WHERE product_id = ?', args: [productId] });

        // 2. Eliminar stock asociado
        await client.execute({ sql: 'DELETE FROM product_stock WHERE product_id = ?', args: [productId] });

        // 3. Eliminar producto
        await client.execute({ sql: 'DELETE FROM products WHERE id = ?', args: [productId] });

        io.emit('productsUpdated');
        res.status(200).json({ message: 'Producto eliminado correctamente.' });
    } catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({ message: 'Error al eliminar producto.' });
    }
});

// 🔑 ENDPOINT: Obtener productos "Tendencia" para el Carrusel (Público)
// 🔑 ENDPOINT ACTUALIZADO: Obtener productos "Tendencia" con TODOS los detalles
app.get('/products/trending-carousel', async (req, res) => {
    try {
        // Seleccionamos los productos marcados como trending
        const result = await client.execute({
            sql: `SELECT * FROM products WHERE is_trending = 1 LIMIT 4`,
            args: []
        });

        // Mapeamos TODOS los campos necesarios para el ProductDetailModal
        const products = result.rows.map(p => ({
            id: p.id,
            name: p.name,
            platform: p.platform,
            description: p.description,
            isRenewable: p.is_renewable === 1,
            delivery: p.delivery,
            duration: p.duration,
            type: p.type,
            priceStandard: p.price_standard || 0,
            pricePremium: p.price_premium || 0,
            priceRenewalStandard: p.price_renewal_standard || 0,
            priceRenewalPremium: p.price_renewal_premium || 0,
            imageUrl: p.image_url,
            images: JSON.parse(p.images || '[]'),
            stock: p.stock || 0,
            provider: p.provider,
            iconName: p.icon_name,
            creatorUserId: p.creator_user_id,
            isPublished: p.is_published === 1,
            publicationEndDate: p.publication_end_date,
            isBestSeller: p.is_best_seller === 1,
            isOffer: p.is_offer === 1,
            isTrending: p.is_trending === 1
        }));

        res.status(200).json(products);
    } catch (error) {
        console.error('Fetch trending error:', error);
        res.status(500).json({ message: 'Error al cargar tendencias.' });
    }
});

app.get('/supplier/sales/:providerId', async (req, res) => {
    const { providerId } = req.params;

    try {
        const result = await client.execute({
            sql: `
                SELECT 
                    p.id as product_id,       -- 🟢 CRÍTICO: Necesario para la devolución
                    u.id as buyer_id,         -- 🟢 CRÍTICO: Necesario para la devolución
                    p.name as product_name,
                    p.platform,
                    p.price_standard,
                    p.price_premium,
                    u.username as buyer_name,
                    u.phone as buyer_phone,
                    u.role as buyer_role,
                    COUNT(ps.id) as quantity,
                    ps.sold_at
                FROM product_stock ps
                JOIN products p ON ps.product_id = p.id
                JOIN users u ON ps.sold_to_user_id = u.id
                WHERE ps.provider_user_id = ? AND ps.is_sold = 1
                GROUP BY ps.sold_at, ps.sold_to_user_id, ps.product_id
                ORDER BY ps.sold_at DESC
            `,
            args: [providerId]
        });

        const sales = result.rows.map(row => {
            let unitPrice = row.price_standard;
            if (row.buyer_role === 'distribuidor' || row.buyer_role === 'proveedor' || row.buyer_role === 'Admin') {
                unitPrice = row.price_premium;
            } else if (row.buyer_role === 'Distribuidor Premium') {
                unitPrice = row.price_premium * 0.9;
            }

            return {
                productId: row.product_id, // 🟢 Mapeado
                buyerId: row.buyer_id,     // 🟢 Mapeado
                productName: row.product_name,
                platform: row.platform,
                buyerName: row.buyer_name,
                buyerPhone: row.buyer_phone || '',
                buyerRole: row.buyer_role,
                quantity: row.quantity,
                total: unitPrice * row.quantity,
                unitPrice: unitPrice, // Guardamos el precio unitario para facilitar el cálculo
                // Usamos sold_at tal cual viene de la BD para la búsqueda exacta
                fullDate: row.sold_at,
                displayDate: new Date(row.sold_at).toLocaleDateString('es-PE', {
                    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                })
            };
        });

        res.status(200).json(sales);

    } catch (error) {
        console.error('Fetch supplier sales error:', error);
        res.status(500).json({ message: 'Error al obtener las ventas.' });
    }
});

// 🔑 NUEVO ENDPOINT: Obtener pedidos "A pedido" de un proveedor
app.get('/supplier/orders/:providerId', async (req, res) => {
    const { providerId } = req.params;

    try {
        const result = await client.execute({
            sql: `
                SELECT 
                    o.id,
                    o.purchase_id,
                    o.quantity,
                    o.created_at,
                    p.name as product_name,
                    u.username as buyer_name,
                    u.role as buyer_role,
                    u.phone as buyer_phone
                FROM orders o
                JOIN products p ON o.product_id = p.id
                JOIN users u ON o.buyer_user_id = u.id
                WHERE o.provider_user_id = ?
                ORDER BY o.created_at DESC
            `,
            args: [providerId]
        });

        const orders = result.rows.map(row => ({
            id: row.id,
            purchaseId: row.purchase_id,
            productName: row.product_name,
            buyerName: row.buyer_name,
            buyerRole: row.buyer_role,
            buyerPhone: row.buyer_phone,
            quantity: row.quantity,
            date: new Date(row.created_at).toLocaleDateString('es-PE', {
                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            })
        }));

        res.status(200).json(orders);

    } catch (error) {
        console.error('Fetch supplier orders error:', error);
        res.status(500).json({ message: 'Error al obtener los pedidos.' });
    }
});

// 🔑 NUEVO ENDPOINT: Configurar productos del Carrusel (Bulk Update)
app.post('/admin/products/set-carousel', async (req, res) => {
    const { productIds } = req.body; // Array de IDs [1, 2, 3]

    if (!Array.isArray(productIds)) {
        return res.status(400).json({ message: 'Formato de datos inválido.' });
    }
    if (productIds.length > 4) {
        return res.status(400).json({ message: 'Máximo 4 productos permitidos en el carrusel.' });
    }

    try {
        // 1. Transacción: Primero quitamos el flag 'is_trending' a TODOS
        await client.execute("UPDATE products SET is_trending = 0");

        // 2. Si hay IDs seleccionados, les ponemos el flag
        if (productIds.length > 0) {
            // Construimos placeholders dinámicos (?, ?, ?)
            const placeholders = productIds.map(() => '?').join(',');

            await client.execute({
                sql: `UPDATE products SET is_trending = 1 WHERE id IN (${placeholders})`,
                args: productIds
            });
        }

        // 3. Notificar cambios
        io.emit('productsUpdated');

        res.status(200).json({ message: 'Carrusel actualizado exitosamente.' });

    } catch (error) {
        console.error('Set carousel error:', error);
        res.status(500).json({ message: 'Error al actualizar el carrusel.' });
    }
});

// 🔑 SECCIÓN DE INVENTARIO (STOCK DETALLADO)

// 1. Obtener todo el inventario de un proveedor (Agrupado por producto en el frontend)
app.get('/supplier/inventory/:providerId', async (req, res) => {
    const { providerId } = req.params;
    try {
        // Obtenemos todo el stock unido con información del producto
        const result = await client.execute({
            sql: `
                SELECT 
                    ps.id as stock_id,
                    ps.data,
                    ps.is_sold,
                    ps.sold_at,
                    p.id as product_id,
                    p.name as product_name,
                    p.platform,
                    p.is_published,
                    p.publication_end_date
                FROM product_stock ps
                JOIN products p ON ps.product_id = p.id
                WHERE ps.provider_user_id = ?
                ORDER BY p.name, ps.created_at DESC
            `,
            args: [providerId]
        });

        const inventory = result.rows.map(row => ({
            id: row.stock_id,
            productId: row.product_id,
            productName: row.product_name,
            platform: row.platform,
            data: JSON.parse(row.data),
            isSold: row.is_sold === 1,
            soldAt: row.sold_at,
            isPublished: row.is_published === 1,
            publicationEndDate: row.publication_end_date
        }));

        res.status(200).json(inventory);
    } catch (error) {
        console.error('Fetch inventory error:', error);
        res.status(500).json({ message: 'Error al obtener el inventario.' });
    }
});

// 2. Añadir stock a un producto existente
app.post('/supplier/stock/add', async (req, res) => {
    const { productId, providerId, items } = req.body; // items es array de credenciales

    if (!productId || !providerId || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'Datos inválidos.' });
    }

    try {
        // Insertar cada item
        for (const item of items) {
            await client.execute({
                sql: `INSERT INTO product_stock (product_id, provider_user_id, data, is_sold) VALUES (?, ?, ?, 0)`,
                args: [productId, providerId, JSON.stringify(item)]
            });
        }

        // Actualizar contador de stock en producto
        // Primero contamos el stock real disponible
        const countResult = await client.execute({
            sql: "SELECT COUNT(*) as count FROM product_stock WHERE product_id = ? AND is_sold = 0",
            args: [productId]
        });
        const newCount = countResult.rows[0].count;

        await client.execute({
            sql: "UPDATE products SET stock = ? WHERE id = ?",
            args: [newCount, productId]
        });

        io.emit('productsUpdated'); // Notificar cambio de stock global
        res.status(200).json({ message: 'Stock añadido correctamente.' });

    } catch (error) {
        console.error('Add stock error:', error);
        res.status(500).json({ message: 'Error al añadir stock.' });
    }
});

// 3. Editar un ítem de stock específico (Credenciales)
app.put('/supplier/stock/:stockId', async (req, res) => {
    const { stockId } = req.params;
    const { data } = req.body; // Nuevo objeto JSON de credenciales

    try {
        await client.execute({
            sql: "UPDATE product_stock SET data = ? WHERE id = ?",
            args: [JSON.stringify(data), stockId]
        });
        res.status(200).json({ message: 'Ítem actualizado.' });
    } catch (error) {
        console.error('Update stock item error:', error);
        res.status(500).json({ message: 'Error al actualizar el ítem.' });
    }
});

// 4. Eliminar un ítem de stock específico
app.delete('/supplier/stock/:stockId', async (req, res) => {
    const { stockId } = req.params;

    try {
        // Obtener productId antes de borrar para actualizar contador
        const stockItem = await client.execute({
            sql: "SELECT product_id, is_sold FROM product_stock WHERE id = ?",
            args: [stockId]
        });

        if (stockItem.rows.length === 0) return res.status(404).json({ message: 'Ítem no encontrado.' });

        const { product_id, is_sold } = stockItem.rows[0];

        // Borrar
        await client.execute({
            sql: "DELETE FROM product_stock WHERE id = ?",
            args: [stockId]
        });

        // Si no estaba vendido, actualizamos el contador del producto
        if (is_sold === 0) {
            const countResult = await client.execute({
                sql: "SELECT COUNT(*) as count FROM product_stock WHERE product_id = ? AND is_sold = 0",
                args: [product_id]
            });
            await client.execute({
                sql: "UPDATE products SET stock = ? WHERE id = ?",
                args: [countResult.rows[0].count, product_id]
            });
            io.emit('productsUpdated');
        }

        res.status(200).json({ message: 'Ítem eliminado.' });

    } catch (error) {
        console.error('Delete stock item error:', error);
        res.status(500).json({ message: 'Error al eliminar el ítem.' });
    }
});

// Inicializar DB, sembrar Admin y arrancar servidor
initializeDb()
    .then(seedAdminUser)
    .then(() => {
        // Usar httpServer para escuchar
        httpServer.listen(PORT, () => {
            console.log(`Backend Server running on http://localhost:${PORT}`);
            console.log(`Socket.io running on http://localhost:${PORT}`);
        });
    })
    .catch(err => {
        console.error("Failed to start server due to DB initialization or seeding error:", err);
        process.exit(1);
    });