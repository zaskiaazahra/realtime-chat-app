const socket = io();

const username = localStorage.getItem("username");

let selectedUser = "";

const userList = document.getElementById("user-list");

const chatBox = document.getElementById("chat-box");

const usernameHeader = document.getElementById("username");

const status = document.getElementById("status");

// ==================== PROFILE ====================

usernameHeader.innerText = username;

fetch("/profile/" + username)

.then(res=>res.json())

.then(data=>{

    if(data.profile_picture){

        document.getElementById("profile-picture").src=

        "/uploads/"+data.profile_picture;

    }

});

// ==================== ONLINE ====================

socket.emit("user_online",username);

socket.on("online_users",(users)=>{

    if(selectedUser==="") return;

    if(users.includes(selectedUser)){

        status.innerHTML="🟢 Online";

    }else{

        status.innerHTML="⚪ Offline";

    }

});

// ==================== LOAD USERS ====================

function loadUsers(){

fetch("/users/"+username)

.then(res=>res.json())

.then(users=>{

userList.innerHTML="";

users.forEach(user=>{

userList.innerHTML+=`

<div class="contact"

onclick="selectUser('${user.username}')">

<img

<img
src="${user.profile_picture ? '/uploads/' + user.profile_picture : ''}"
onerror="this.style.display='none'"
style="width:45px;height:45px;border-radius:50%;margin-right:10px;object-fit:cover;">

${user.username}

</div>

`;

});

});

}

loadUsers();

// ==================== SELECT USER ====================

window.selectUser=function(user){

    selectedUser=user.trim();

    console.log("SELECT =",selectedUser);

    usernameHeader.innerHTML=user;

    loadMessages();

}

// ==================== LOAD CHAT ====================

function loadMessages(){

    if(selectedUser==="") return;

    fetch(`/messages/${username}/${selectedUser}`)

    .then(res=>res.json())

    .then(data=>{

        chatBox.innerHTML="";

        data.forEach(chat=>{

            const myClass=
            chat.sender===username
            ?"my-message"
            :"other-message";

            const content=
            chat.image
            ?`<img src="/uploads/${chat.image}" class="chat-image">`
            :chat.message;

            const time=
            new Date(chat.created_at)
            .toLocaleTimeString(
                "id-ID",
                {
                    hour:"2-digit",
                    minute:"2-digit"
                }
            );
            console.log({
    receiver: chat.receiver,
    username: username,
    sender: chat.sender,
    selectedUser: selectedUser,
    is_read: chat.is_read
});

           chatBox.innerHTML += `
<div class="message ${myClass}"
     ondblclick="deleteMessage(${chat.id})">

    <div>
        ${content}
    </div>

    <div class="message-footer">

        <span class="time">
            ${time}
        </span>

        ${
            chat.sender===username
            ? `<span class="check" id="check-${chat.id}">
                ${chat.is_read ? "✓✓" : "✓"}
               </span>`
            : ""
        }

    </div>

</div>
`;
            if(

                chat.receiver===username &&

                chat.sender===selectedUser &&

                chat.is_read==0

            ){

                socket.emit(

                    "message_read",

                    chat.id

                );

            }

        });

        chatBox.scrollTop=
        chatBox.scrollHeight;
        data.forEach(chat => {

    if (
        chat.receiver === username &&
        chat.sender === selectedUser &&
        chat.is_read == 0
    ) {

        console.log("KIRIM READ:", chat.id);

socket.emit("message_read", chat.id);

    }

});
    });

}


// ==================== SEND TEXT ====================

function sendMessage(){

    const input =
    document.getElementById("message");

    const message =
    input.value.trim();

    if(message==="" || selectedUser==="") return;

    socket.emit("send_message",{

    sender: username.trim(),

    receiver: selectedUser.trim(),

    message

});

    input.value="";

}
// ==================== SEND IMAGE ====================

document
.getElementById('image')
.addEventListener(
    'change',
    async function(){

        const file =
        this.files[0];
        if(selectedUser==="") return;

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
            "send_image",
            {
                sender: username,
                receiver: selectedUser,
                image: result.filename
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

socket.on("receive_message", () => {

    loadMessages();

});
socket.on("receive_image", () => {

    loadMessages();

});

// ==================== TYPING ====================

function typing(){

    socket.emit(
    "typing",
    {
        sender:username,
        receiver:selectedUser
    }
);

}

socket.on(
    "show_typing",
    (data)=>{

        if(data.sender!==selectedUser) return;

        document
        .getElementById("typing")
        .innerHTML=

        `${data.sender} sedang mengetik...`;

        setTimeout(()=>{

            document
            .getElementById("typing")
            .innerHTML="";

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

socket.on(
    "message_read",
    (id)=>{

        const check=

        document.getElementById(

            "check-"+id

        );

        if(check){

            check.innerHTML="✓✓";

            check.style.color="#4FC3F7";

        }

    }
);
let selectedMessageId = null;

function deleteMessage(id){

    selectedMessageId = id;

    document.getElementById("deleteModal").style.display = "flex";

}

function confirmDelete(){

    socket.emit("delete_message", selectedMessageId);

    closeDelete();

}

function closeDelete(){

    document.getElementById("deleteModal").style.display = "none";

}

socket.on("message_deleted", () => {

    loadMessages();

});