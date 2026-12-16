const logout = document.getElementById("logout");

logout.addEventListener('click', async () => {
    const response = await fetch('/api/logout', {
       method: "POST"});
    window.location.href = '/'
});

async function loadDashboard(){
    try {
        const response = await fetch('/api/me', {
            method: "GET",
            headers: {"Accept": "application/json"}
        });
        const data = await response.json();
        if (!response.ok){
            window.location.href = '/';
            return;
        }
        const welcome = document.getElementById("welcome");
        const p = document.getElementById("role-info");

        welcome.textContent = "Welcome, " + data.username;
        const ROLE_TEXT = {
            admin: "You can manage the users.",
            medecin: "Your consultation requests will appear here.",
            patient: "You will be able to request a consultation here.",
            tuteur: "The patients you look after will appear here.",
        };
        p.textContent = ROLE_TEXT[data.role];


    }
    catch (e){
        const p = document.getElementById("info");
        p.textContent = e;
    }

}












loadDashboard();