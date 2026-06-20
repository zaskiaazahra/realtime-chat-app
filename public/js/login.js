document
.getElementById('loginForm')
.addEventListener('submit', async (e)=>{

    e.preventDefault();

    const email =
    document.getElementById('email').value;

    const password =
    document.getElementById('password').value;

    const response =
    await fetch('/login',{

        method:'POST',

        headers:{
            'Content-Type':'application/json'
        },

        body:JSON.stringify({
            email,
            password
        })

    });

    const result =
    await response.json()
    .catch(()=>null);

    if(result && result.success){

        localStorage.setItem(
            'username',
            result.username
        );

        window.location.href =
        '/chat.html';

    }else{

        alert('Login Gagal');

    }

});