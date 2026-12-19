
function createRow(user){
    const tr = document.createElement('tr');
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
    return tr;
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
        const msg = document.getElementById('message');
        msg.textContent = "Something went wrong";
        msg.classList.add('text-danger');
        return;
    }
}

loadUsers();