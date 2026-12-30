const translate = {
    planifiee: "Planned",
    realisee: "Done",
    annulee: "Cancelled",
    absent: "Missed"
};
const msg = document.getElementById('info');
const access_levels = {
    lecture: "Read",
    ecriture: "Write",
    complet: "Full"
};

const formMsg = document.getElementById("form-message");

const form = document.getElementById("consult-form");

const options = document.getElementById('patient-select');

async function setStatus(id, statut){
    try {
        const response = await fetch('/api/doctor/consultations/'+id.toString(), {
            method:"PATCH",
            headers: { "Content-Type": "application/json" },
            body:JSON.stringify({"statut": statut})
        });
        const data = await response.json();
        if (!response.ok) {
            msg.textContent = data.error;
            msg.classList.add("text-danger");
            return;
        }
        msg.textContent = "";
        loadConsultations();
    }catch (e){
        console.error(e);
        msg.textContent = "Something went wrong";
        msg.classList.add("text-danger");

    }
}

async function loadPatients(){
    try {
        const response = await fetch('/api/doctor/patients', {
            method: 'GET',
            headers: {"Accept": "application/json"}

        });
        const patients = await response.json();
        if (!response.ok){
            window.location.href = '/dashboard.html';
            return;
        }
        const tbody = document.getElementById('patients');
        tbody.replaceChildren();
        options.replaceChildren();
        const defaultOption = document.createElement('option');
        defaultOption.selected;
        defaultOption.textContent = "Select a patient";
        defaultOption.value = "";

        options.appendChild(defaultOption);
        for (const patient of patients){
            const option = document.createElement('option');
            option.value = patient.id_patient;
            option.textContent = patient.nom +' ('+patient.numero_dossier+')';
            options.appendChild(option);
            const tr = document.createElement('tr');
            for (const [key,cell] of Object.entries(patient)){
                if (key === "date_fin"){
                    if (!cell){
                        addCell(tr, "No end date");
                    }else{
                        addCell(tr, cell.slice(0, 16));
                    }

                }else if (key === "niveau_acces"){
                    addCell(tr, access_levels[cell])
                }
                else{
                    addCell(tr, cell);
                }
            }
            tbody.appendChild(tr);
            tr.style.cursor = "pointer";
            tr.addEventListener("click", () => {
                window.location.href = "/patient.html?id=" + patient.id_patient;
            });
        }

    }catch (e){
        console.error(e);
        msg.textContent = "Something went wrong";
        msg.classList.add('text-danger');
        return;
    }
}

async function loadConsultations(){
    try {
        const response = await fetch('/api/doctor/consultations', {
            method: 'GET',
            headers: {"Accept": "application/json"}

        });
        const consultations = await response.json();
        if (!response.ok){
            window.location.href = '/dashboard.html';
            return;
        }
        const tbody = document.getElementById('consultations');
        tbody.replaceChildren();

        const dropDownHtml = `
                  <button class="btn btn-primary dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" id="drop">
                    Status
                  </button>
                  <ul class="dropdown-menu">
                    <li><a class="dropdown-item" href="#" data-statut="realisee">Done</a></li>
                    <li><a class="dropdown-item" href="#" data-statut="annulee">Cancelled</a></li>
                    <li><a class="dropdown-item" href="#" data-statut="absent">Missed</a></li>
                  </ul>
        
        `;

        for (const consultation of consultations){
            const tr = document.createElement('tr');
            const div = document.createElement('div');
            const button = document.getElementById("drop");

            div.innerHTML = dropDownHtml;
            div.className = 'dropdown';

            const drop = div.querySelector('.dropdown-toggle');
            for (const [key,cell] of Object.entries(consultation)){
                if (key === "statut"){
                    addCell(tr, translate[cell]);
                    if (cell !== "planifiee"){
                        drop.classList.add("disabled");
                        drop.classList.add("btn-secondary");

                    }
                    if (cell === "realisee"){
                        drop.classList.add("btn-success");
                    }if (cell === "annulee"){
                        drop.classList.add("btn-danger");
                    }if (cell === "absent"){
                    }
                }
                else{
                    addCell(tr, cell);
                }
            }
            const dropdownLinks = div.querySelectorAll('.dropdown-item');

            addCell(tr,'').appendChild(div);
            tbody.appendChild(tr);

            dropdownLinks.forEach((link) => {
                link.addEventListener('click', (event) => {
                    event.preventDefault();
                    setStatus(consultation.id_consultation, link.dataset.statut);
                });
            });
        }

    }catch (e){
        console.error(e);
        msg.textContent = "Something went wrong";
        msg.classList.add('text-danger');
        return;
    }
}
function addCell(tr, text) {
    const td = document.createElement("td");
    td.textContent = text;
    tr.append(td);
    return td;
}

form.addEventListener("submit" ,async (e) => {
   e.preventDefault();
   const consultation = Object.fromEntries(new FormData(form));
   const {id_patient, date, motif} = consultation || {};
   try{
       const response = await fetch("/api/doctor/consultations", {
           method: "POST",
           headers: {"Content-Type":"application/json"},
           body: JSON.stringify({id_patient, date, motif})
       });

       const data = await response.json();

       if(!response.ok){
           const {error} = data || {};
           formMsg.textContent = error;
           formMsg.className = "text-danger";
           return;
       }
       msg.textContent = "Consultation created with success id number: "+ data.id;
       msg.className = "text-success";
       bootstrap.Modal.getOrCreateInstance(document.getElementById("consultModal")).hide();
       loadConsultations();

   }catch (e){
       console.error(e);
       formMsg.textContent = "An error has occurred";
       formMsg.className = "text-danger";
       return;
   }

});

loadConsultations()
loadPatients()