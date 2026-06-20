document
.getElementById('registerForm')
.addEventListener('submit', async function(e){

    e.preventDefault();

    const username =
    document.getElementById('username').value;

    const email =
    document.getElementById('email').value;

    const password =
    document.getElementById('password').value;

    try{

        const response =
        await fetch('/register',{

            method:'POST',

            headers:{
                'Content-Type':'application/json'
            },

            body:JSON.stringify({
                username,
                email,
                password
            })

        });

        const result =
        await response.text();

        alert(result);

        document
        .getElementById('registerForm')
        .reset();

    }catch(error){

        console.log(error);

        alert('Terjadi Error');

    }

});