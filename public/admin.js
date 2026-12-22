const msg = document.getElementById('message');
const form = document.getElementById('user-form');
const dropdown = document.getElementById('role');
const container = document.getElementById('role-fields');
const formMsg = document.getElementById("form-message");



dropdown.addEventListener('change', (e) => {
    container.replaceChildren();
    const role = dropdown.value;
    if (role === "patient"){
        container.innerHTML = `
                        <div class="mb-3">
                            <label for="nom" class="form-label" >Nom</label>
                            <input type="text" class="form-control" name="nom" required>
                        </div>
                        <div class="mb-3">
                            <label for="prenom" class="form-label">Prenom</label>
                            <input type="text" class="form-control" name="prenom" required>
                        </div>
                        <div class="mb-3">
                            <label for="telephone" class="form-label">Telephone</label>
                            <input type="tel" class="form-control" name="telephone" required>
                        </div>
                        <div class="mb-3">
                            <label for="adresse" class="form-label">Adresse</label>
                            <input type="text" class="form-control" name="adresse" required>
                        </div>
                        <div class="mb-3">
                            <label for="date_naissance" class="form-label">Birthdate</label>
                            <input type="date" class="form-control" name="date_naissance" required>
                        </div>
                        <label for="groupe_sanguin" class="form-label">Select the blood type</label>
                        <select class="multiple form-select" name="groupe_sanguin" aria-label="Select the blood type" required>
                            <option value="" disabled selected>-- Select the blood type --</option>
                            <option value="A+">A+</option>
                            <option value="A-">A-</option>
                            <option value="B+">B+</option>
                            <option value="B-">B-</option>
                            <option value="AB+">AB+</option>
                            <option value="AB-">AB-</option>
                            <option value="O+">O+</option>
                            <option value="O-">O-</option>
                        </select><label for="sexe" class="form-label">Select the sexe</label>
                        <select class="multiple form-select" name="sexe" aria-label="Select the sexe" required>
                            <option value="" disabled selected>-- Select the sexe --</option>
                            <option value="M">Male</option>
                            <option value="F">Female</option>
                        </select>
                        <div class="mb-3">
                            <label for="allergies" class="form-label">Allergies</label>
                            <input type="text" class="form-control" name="allergies">
                        </div>
                        <div class="mb-3">
                            <label for="antecedents_medicaux" class="form-label">Antecedents medicaux</label>
                            <input type="text" class="form-control" name="antecedents_medicaux">
                        </div>
                        
                        
        `;
    }
    if (role === "tuteur"){
        container.innerHTML = `
                        <div class="mb-3">
                            <label for="nom" class="form-label">Nom</label>
                            <input type="text" class="form-control" name="nom" required>
                        </div>
                        <div class="mb-3">
                            <label for="prenom" class="form-label">Prenom</label>
                            <input type="text" class="form-control" name="prenom" required>
                        </div>
                        <div class="mb-3">
                            <label for="telephone" class="form-label">Telephone</label>
                            <input type="tel" class="form-control" name="telephone" required>
                        </div>
                       
                        <div class="mb-3">
                            <label for="adresse" class="form-label">Adresse </label>
                            <input type="text" class="form-control" name="adresse" required>
                        </div>
        `;
    }
    if (role === "medecin"){
        container.innerHTML = `
                        <div class="mb-3">
                            <label for="nom" class="form-label">Nom</label>
                            <input type="text" class="form-control" name="nom" required>
                        </div>
                        <div class="mb-3">
                            <label for="prenom" class="form-label">Prenom</label>
                            <input type="text" class="form-control" name="prenom" required>
                        </div>
                        <div class="mb-3">
                            <label for="telephone" class="form-label">Telephone</label>
                            <input type="tel" class="form-control" name="telephone" required>
                        </div>
                        <div class="mb-3">
                            <label for="numero_professionnel" class="form-label">Numero professionnel</label>
                            <input type="tel" class="form-control" name="numero_professionnel" required>
                        </div>
                        <div class="mb-3">
                            <label for="adresse_professionnelle" class="form-label">Adresse professionnelle</label>
                            <input type="text" class="form-control" name="adresse_professionnelle" required>
                        </div>
        `;
    }

});

function createRow(user){
    const tr = document.createElement('tr');
    const button = document.createElement('button');
    for (let [key,value] of Object.entries(user)){
        const td = document.createElement('td');
        if (key === 'actif'){
            if (user[key] == 1){
                td.classList.add('text-success');
                value = "Actif";
            }
            else{
                td.classList.add('text-danger');
                value = "Disabled";
            }
        }
        td.textContent = value;
        tr.append(td);
    }
    button.textContent = Boolean(user.actif)?"Disable":"Enable";
    button.className = "btn btn-sm ";
    button.classList.add(!Boolean(user.actif)?"btn-outline-success":"btn-outline-danger");
    tr.append(button);
    button.addEventListener('click', () => setActive(user.id_compte, !user.actif));

    return tr;
}

async function setActive(id, active){
    try {
        const response = await fetch('/api/admin/users/'+id.toString(), {
            method:"PATCH",
            headers: { "Content-Type": "application/json" },
            body:JSON.stringify({"active": active})
        });
        const data = await response.json();
        if (!response.ok) {
            msg.textContent = data.error;
            msg.classList.add("text-danger");
            return;
        }
        msg.textContent = "";
        loadUsers();
    }catch (e){
        console.error(e);
        msg.textContent = "Something went wrong";
        msg.classList.add("text-danger");

    }
}


async function loadUsers(){
    try {
        const response = await fetch('/api/admin/users', {
            method: 'GET',
            headers: {"Accept": "application/json"}

        });
        const users = await response.json();
        if (!response.ok){
            window.location.href = '/dashboard.html';
            return;
        }
        const tbody = document.getElementById('users');
        tbody.replaceChildren();
        for (const user of users){
            const tr = createRow(user);
            tbody.appendChild(tr);
        }

    }catch (e){
        console.error(e);
        msg.textContent = "Something went wrong";
        msg.classList.add('text-danger');
        return;
    }
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();

   const data = Object.fromEntries(new FormData(form));
   const {username, password, confirmPassword, email, role, ...profile} = data;
    if (password !== confirmPassword) {
        formMsg.textContent = "";
        formMsg.textContent = "Passwords are not matching";
        return;
    }
   try {
       const response = await fetch("/api/admin/users", {
           method: "POST",
           headers: {"Content-Type":"application/json"},
           body: JSON.stringify({ username, password, email, role, profile })
       });

       const result = await response.json();
       if (!response.ok){
           const {error} = result || {};
           formMsg.textContent = "";
           formMsg.textContent = error;
       }
       if (response.ok){
           formMsg.textContent = "";
           bootstrap.Modal.getOrCreateInstance(document.getElementById("userModal")).hide();
           form.reset();
           container.replaceChildren();
           loadUsers();
       }

   }catch (e){
       console.error(e);
       formMsg.textContent = "";
       formMsg.textContent = "Something went wrong";
   }
});

loadUsers();