
const form = document.getElementById("login-form");
const msg = document.getElementById("message");
const card = document.getElementById("card");

function addAlert(card, msg){
    if (!card.classList.contains("border-danger")){
        card.classList.add("border-danger");
    }if (!msg.classList.contains("text-danger")){
        msg.classList.add("text-danger");
    }
}
function removeAlert(card, msg){
    if (card.classList.contains("border-danger")){
        card.classList.remove("border-danger");
    }if (msg.classList.contains("text-danger")){
        msg.classList.remove("text-danger");
    }
}
form.in
form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.textContent = "";
    let username = form.username.value;
    let password = form.password.value;
    username = username.trim();

    if (password.length < 1 || username.length < 1){
        msg.textContent = "Please fill both fields";
        addAlert(card,msg);
        return;
    }
    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
        });
        const data = await response.json();

        if (!response.ok) {
            msg.textContent = data.error;
            addAlert(card,msg);
            return;
        }
        removeAlert(card, msg);
        window.location.href = 'dashboard.html';

    } catch (err) {
        msg.textContent = "Cannot reach the server";
        addAlert(card, msg)
    }


    });

