const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const db = require('./config/db');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==================== MULTER ====================

const storage = multer.diskStorage({

    destination: (req, file, cb) => {

        cb(
            null,
            'public/uploads/'
        );

    },

    filename: (req, file, cb) => {

        cb(
            null,
            Date.now() +
            path.extname(
                file.originalname
            )
        );

    }

});

const upload = multer({
    storage: storage
});

// ==================== ONLINE USERS ====================

let onlineUsers = {};

// ==================== REGISTER ====================

app.post('/register', async (req, res) => {

    const {
        username,
        email,
        password
    } = req.body;

    try {

        const hashedPassword =
        await bcrypt.hash(
            password,
            10
        );

        db.query(

            'INSERT INTO users (username,email,password) VALUES (?,?,?)',

            [
                username,
                email,
                hashedPassword
            ],

            (err) => {

                if (err) {

                    console.log(err);

                    return res
                    .status(500)
                    .send(
                        'Register Gagal'
                    );

                }

                res.send(
                    'Register Berhasil'
                );

            }

        );

    } catch (error) {

        console.log(error);

        res.status(500)
        .send(
            'Terjadi Kesalahan'
        );

    }

});

// ==================== LOGIN ====================

app.post('/login', (req, res) => {

    const {
        email,
        password
    } = req.body;

    db.query(

        'SELECT * FROM users WHERE email = ?',

        [email],

        async (err, result) => {

            if (err) {

                return res.send(
                    'Login Gagal'
                );

            }

            if (
                result.length === 0
            ) {

                return res.send(
                    'Email Tidak Ditemukan'
                );

            }

            const user =
            result[0];

            const match =
            await bcrypt.compare(
                password,
                user.password
            );

            if (!match) {

                return res.send(
                    'Password Salah'
                );

            }

            res.json({

                success: true,

                username:
                user.username,

                email:
                user.email

            });

        }

    );

});

// ==================== UPLOAD IMAGE ====================

app.post(
    '/upload',
    upload.single('image'),
    (req, res) => {

        res.json({

            filename:
            req.file.filename

        });

    }
);

// ==================== SAVE PROFILE ====================

app.post(
    '/save-profile-picture',
    (req, res) => {

        console.log(req.body);

        const {
            username,
            profile_picture
        } = req.body;

        db.query(

            'UPDATE users SET profile_picture = ? WHERE username = ?',

            [
                profile_picture,
                username
            ],

            (err) => {

                if(err){

                    console.log(err);

                    return res
                    .status(500)
                    .send('Gagal');

                }

                res.send(
                    'Berhasil'
                );

            }

        );

    }
);

// ==================== GET PROFILE ====================

app.get(
    '/profile/:username',
    (req, res) => {

        db.query(

            'SELECT profile_picture FROM users WHERE username = ?',

            [
                req.params.username
            ],

            (err, result) => {

                if (err) {

                    console.log(err);

                    return res.json({});

                }

                if (
                    result.length === 0
                ) {

                    return res.json({});

                }

                res.json(
                    result[0]
                );

            }

        );

    }
);

// ==================== GET MESSAGES ====================

app.get('/messages', (req, res) => {

    db.query(

        'SELECT * FROM messages ORDER BY id ASC',

        (err, result) => {

            if (err) {

                console.log(err);

                return res
                .status(500)
                .json([]);

            }

            res.json(result);

        }

    );

});

// ==================== SOCKET IO ====================

io.on(
    'connection',
    (socket) => {

        console.log(
            'User Connected:',
            socket.id
        );

        // USER ONLINE

        socket.on(
            'user_online',
            (username) => {

                onlineUsers[
                    socket.id
                ] = username;

                io.emit(
                    'online_users',
                    Object.values(
                        onlineUsers
                    )
                );

            }
        );

        // SEND TEXT

        socket.on(
            'send_message',
            (data) => {

                db.query(

                    'INSERT INTO messages (username,message) VALUES (?,?)',

                    [
                        data.username,
                        data.message
                    ],

                    (err) => {

                        if (err) {

                            console.log(err);

                            return;

                        }

                        io.emit(
                            'receive_message',
                            data
                        );

                    }

                );

            }
        );

        // SEND IMAGE

        socket.on(
            'send_image',
            (data) => {

                db.query(

                    'INSERT INTO messages (username,image) VALUES (?,?)',

                    [
                        data.username,
                        data.image
                    ],

                    (err) => {

                        if (err) {

                            console.log(err);

                            return;

                        }

                        io.emit(
                            'receive_image',
                            data
                        );

                    }

                );

            }
        );

        // TYPING

        socket.on(
            'typing',
            (username) => {

                socket.broadcast.emit(
                    'show_typing',
                    username
                );

            }
        );

        // DISCONNECT

        socket.on(
            'disconnect',
            () => {

                delete onlineUsers[
                    socket.id
                ];

                io.emit(
                    'online_users',
                    Object.values(
                        onlineUsers
                    )
                );

                console.log(
                    'User Disconnected'
                );

            }
        );

    }
);

// ==================== SERVER ====================

server.listen(
    3000,
    () => {

        console.log(
            'Server Running on Port 3000'
        );

    }
);