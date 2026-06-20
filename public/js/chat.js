const socket = io();

const username =
localStorage.getItem('username');

if(username){

    document
    .getElementById('username')
    .innerText = username;

}

function sendMessage(){

    const message =
    document.getElementById('message').value;

    if(message.trim() === ''){
        return;
    }

    socket.emit(
        'send_message',
        `${username}: ${message}`
    );

    document
    .getElementById('message')
    .value = '';

}

function typing(){

    socket.emit(
        'typing',
        username
    );

}

socket.on(
    'receive_message',
    (message)=>{

        document
        .getElementById('chat-box')
        .innerHTML +=
        `<div class="message">${message}</div>`;

    }
);

socket.on(
    'show_typing',
    (user)=>{

        document
        .getElementById('typing')
        .innerHTML =
        `${user} sedang mengetik...`;

        setTimeout(()=>{

            document
            .getElementById('typing')
            .innerHTML='';

        },1000);

    }
);