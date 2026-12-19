const msg = document.getElementById('message');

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

loadUsers();