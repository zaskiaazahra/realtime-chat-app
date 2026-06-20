const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const db = require('./config/db');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==================== REGISTER ====================

app.post('/register', async (req, res) => {

    const { username, email, password } = req.body;

    try {

        const hashedPassword =
        await bcrypt.hash(password, 10);

        const sql =
        'INSERT INTO users (username,email,password) VALUES (?,?,?)';

        db.query(
            sql,
            [username, email, hashedPassword],
            (err, result) => {

                if (err) {

                    console.log(err);

                    return res.status(500)
                    .send('Register Gagal');

                }

                res.send('Register Berhasil');

            }
        );

    } catch (error) {

        console.log(error);

        res.status(500)
        .send('Terjadi Kesalahan');

    }

});

// ==================== LOGIN ====================

app.post('/login', (req, res) => {

    const { email, password } = req.body;

    const sql =
    'SELECT * FROM users WHERE email = ?';

    db.query(
        sql,
        [email],
        async (err, result) => {

            if (err) {

                console.log(err);

                return res.send(
                    'Login Gagal'
                );

            }

            if (result.length === 0) {

                return res.send(
                    'Email Tidak Ditemukan'
                );

            }

            const user = result[0];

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
                username: user.username,
                email: user.email
            });

        }
    );

});

// ==================== SOCKET IO ====================

io.on('connection', (socket) => {

    console.log(
        'User Connected:',
        socket.id
    );

    socket.on(
        'send_message',
        (data) => {

            io.emit(
                'receive_message',
                data
            );

        }
    );

    socket.on(
        'typing',
        (username) => {

            socket.broadcast.emit(
                'show_typing',
                username
            );

        }
    );

    socket.on(
        'disconnect',
        () => {

            console.log(
                'User Disconnected'
            );

        }
    );

});

// ==================== SERVER ====================

server.listen(3000, () => {

    console.log(
        'Server Running on Port 3000'
    );

});