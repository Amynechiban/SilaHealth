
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
        if (data.role === 'admin'){
            const a = document.createElement('a');
            a.href = '/admin.html';
            a.textContent = "Consult users here";
            document.querySelector("main").append(a);
        }
        if (data.role === "medecin"){
            const a = document.createElement('a');
            a.href = '/doctor.html';
            a.textContent = "View patients and consultations here";
            document.querySelector("main").append(a);

        }


    }
    catch (e){
        console.error(e);
        const p = document.getElementById("info");
        p.textContent = "Something went wrong";
        p.classList.add("text-danger");
    }

}

loadDashboard();