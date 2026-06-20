const socket = io();

const username =
localStorage.getItem('username');

if (username) {

    const usernameElement =
    document.getElementById('username');

    if (usernameElement) {

        usernameElement.innerText =
        username;

    }

}

// ==================== LOAD PROFILE ====================

fetch(
    '/profile/' +
    username
)

.then(res => res.json())

.then(data => {

    if(
        data &&
        data.profile_picture
    ){

        document
        .getElementById(
            'profile-picture'
        )
        .src =
        '/uploads/' +
        data.profile_picture;

    }

});

// ==================== ONLINE ====================

socket.emit(
    'user_online',
    username
);

socket.on(
    'online_users',
    (users) => {

        const status =
        document.getElementById(
            'status'
        );

        if (!status) return;

        if (
            users.includes(
                username
            )
        ) {

            status.innerHTML =
            'Online';

        } else {

            status.innerHTML =
            'Offline';

        }

    }
);

// ==================== LOAD CHAT ====================

fetch('/messages')

.then(res => res.json())

.then(data => {

    const chatBox =
    document.getElementById('chat-box');

    data.forEach(chat => {

        const myClass =
        chat.username === username
        ? 'my-message'
        : 'other-message';

        const time =
        new Date(chat.created_at)
        .toLocaleTimeString(
            'id-ID',
            {
                hour:'2-digit',
                minute:'2-digit'
            }
        );

        let content = '';

        if(chat.image){

            content =
            `<img
                src="/uploads/${chat.image}"
                class="chat-image">`;

        }else{

            content =
            chat.message;

        }

        chatBox.innerHTML +=
        `
        <div class="message ${myClass}">

            <div>
                ${content}
            </div>

            <div class="time">
                ${time}
            </div>

        </div>
        `;

    });

});

// ==================== SEND TEXT ====================

function sendMessage() {

    const message =
    document.getElementById('message').value;

    if (
        message.trim() === ''
    ) return;

    socket.emit(
        'send_message',
        {
            username,
            message
        }
    );

    document
    .getElementById('message')
    .value = '';

}

// ==================== SEND IMAGE ====================

document
.getElementById('image')
.addEventListener(
    'change',
    async function(){

        const file =
        this.files[0];

        if(!file) return;

        const formData =
        new FormData();

        formData.append(
            'image',
            file
        );

        const response =
        await fetch(
            '/upload',
            {
                method:'POST',
                body:formData
            }
        );

        const result =
        await response.json();

        socket.emit(
            'send_image',
            {
                username,
                image:
                result.filename
            }
        );

    }
);

// ==================== ENTER ====================

document
.getElementById('message')
.addEventListener(
    'keypress',
    function(e){

        if(
            e.key === 'Enter'
        ){

            sendMessage();

        }

    }
);

// ==================== RECEIVE TEXT ====================

socket.on(
    'receive_message',
    (data)=>{

        const myClass =
        data.username === username
        ? 'my-message'
        : 'other-message';

        const time =
        new Date()
        .toLocaleTimeString(
            'id-ID',
            {
                hour:'2-digit',
                minute:'2-digit'
            }
        );

        const chatBox =
        document.getElementById(
            'chat-box'
        );

        chatBox.innerHTML +=
        `
        <div class="message ${myClass}">

            <div>
                ${data.message}
            </div>

            <div class="time">
                ${time}
            </div>

        </div>
        `;

        chatBox.scrollTop =
        chatBox.scrollHeight;

    }
);

// ==================== RECEIVE IMAGE ====================

socket.on(
    'receive_image',
    (data)=>{

        const myClass =
        data.username === username
        ? 'my-message'
        : 'other-message';

        const chatBox =
        document.getElementById(
            'chat-box'
        );

        chatBox.innerHTML +=
        `
        <div class="message ${myClass}">

            <img
            src="/uploads/${data.image}"
            class="chat-image">

        </div>
        `;

        chatBox.scrollTop =
        chatBox.scrollHeight;

    }
);

// ==================== TYPING ====================

function typing(){

    socket.emit(
        'typing',
        username
    );

}

socket.on(
    'show_typing',
    (user)=>{

        document
        .getElementById(
            'typing'
        )
        .innerHTML =
        `${user} sedang mengetik...`;

        setTimeout(()=>{

            document
            .getElementById(
                'typing'
            )
            .innerHTML='';

        },1000);

    }
);

// ==================== PROFILE PICTURE ====================

document
.getElementById('profile-upload')
.addEventListener(
    'change',
    async function(){

        const file =
        this.files[0];

        if(!file) return;

        const formData =
        new FormData();

        formData.append(
            'image',
            file
        );

        try{

            const response =
            await fetch(
                '/upload',
                {
                    method:'POST',
                    body:formData
                }
            );

            const result =
            await response.json();

            document
            .getElementById(
                'profile-picture'
            )
            .src =
            '/uploads/' +
            result.filename;

            await fetch(
                '/save-profile-picture',
                {
                    method:'POST',

                    headers:{
                        'Content-Type':
                        'application/json'
                    },

                    body:JSON.stringify({

                        username:
                        username,

                        profile_picture:
                        result.filename

                    })

                }
            );

        }catch(error){

            console.log(error);

        }

    }
);