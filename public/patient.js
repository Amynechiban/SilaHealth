const msg = document.getElementById("info");
const params = new URLSearchParams(window.location.search);
const id = Number(params.get("id"));
const endFollowUp = document.getElementById("endFollowUp");
const confirmEnd = document.getElementById("confirmEnd");

const translate = {
    planifiee: "Planned",
    realisee: "Done",
    annulee: "Cancelled",
    absent: "Missed"
};
const access_levels = {
    lecture: "Read",
    ecriture: "Write",
    complet: "Full"
};

const INFO_LABELS = {
    date_naissance: "Born",
    sexe: "Sex",
    groupe_sanguin: "Blood group",
    telephone: "Phone",
    adresse: "Address",
    antecedents_medicaux: "Medical history"
};
const patientName = document.getElementById("patient-name");
const patientMeta = document.getElementById("patient-meta");
const Allergies = document.getElementById("allergies");
const patientInfo = document.getElementById("patient-info");
const Treatments = document.getElementById("treatments");
const consultTbody = document.getElementById("consultations");
const prescTbody = document.getElementById("prescriptions");
const diagTbody = document.getElementById("diagnostics");


async function loadFile(){
    try {
        const response = await fetch("/api/doctor/patients/"+id, {
           method:"GET",
            headers: {"Accept": "application/json"}
        });

        const file = await response.json();
        if (!response.ok){
            window.location.href = '/doctor.html';
            return;
        }
        showFile(file);


    }catch (e) {
        console.error(e);
        msg.textContent = "An error has occurred";
        msg.className = "text-danger";
    }

}

function showFile(file){
    const {access, patient, treatments, prescriptions, diagnostics, consultations} = file;
    const title = patient.sexe === "F" ? "Mrs " : "Mr ";

    patientName.replaceChildren();
    patientMeta.replaceChildren();
    Allergies.replaceChildren();
    patientInfo.replaceChildren();
    Treatments.replaceChildren();
    consultTbody.replaceChildren();
    prescTbody.replaceChildren();
    diagTbody.replaceChildren();

    patientName.textContent = title + patient.nom + " " + patient.prenom;
    patientMeta.textContent = patient.numero_dossier + " · Access: " + access_levels[access];
    confirmEnd.textContent = "You are sure you want to end the follow up with " + patientName.textContent;
    if (patient.allergies) {
        Allergies.textContent = "Allergies: " + patient.allergies;
        Allergies.classList.remove("d-none");
    } else {
        Allergies.classList.add("d-none");
    }

    for (const [key,value] of Object.entries(patient))   {
        const unallowedKeys = ["id_patient","nom", "prenom", "allergies", "numero_dossier"];
        if (!unallowedKeys.includes(key)){
            const li = document.createElement('li');

            if (key === "antecedents_medicaux"){
                li.innerHTML = `<strong>History:</strong> ${value || "None"}`;

            }
            else li.innerHTML = `<strong>${INFO_LABELS[key]}</strong>: ${value}`;
            li.className = "list-group-item";
            patientInfo.appendChild(li);
        }
    }
    if (treatments.length === 0) {
        const li = document.createElement("li");
        li.textContent = "No current treatment";
        li.className = "list-group-item";

        Treatments.appendChild(li);
    }
    for (const t of treatments) {
        const li = document.createElement("li");
        li.textContent = t.nom + " " + t.dosage_reference;
        li.className = "list-group-item";

        Treatments.appendChild(li);
    }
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

    for (const consultation of consultations) {
        const tr = document.createElement('tr');
        const div = document.createElement('div');
        const button = document.getElementById("drop");

        div.innerHTML = dropDownHtml;
        div.className = 'dropdown';

        const drop = div.querySelector('.dropdown-toggle');
        for (const [key, cell] of Object.entries(consultation)) {
            if (key === "statut") {
                addCell(tr, translate[cell]);
                if (cell !== "planifiee") {
                    drop.classList.add("disabled");
                    drop.classList.add("btn-secondary");

                }
                if (cell === "realisee") {
                    drop.classList.add("btn-success");
                }
                if (cell === "annulee") {
                    drop.classList.add("btn-danger");
                }
                if (cell === "absent") {
                }
                if (!consultation.mine) {
                    drop.classList.add("disabled");
                }
            } else {
                if (key === "mine") continue;
                addCell(tr, cell);
            }
        }
        const dropdownLinks = div.querySelectorAll('.dropdown-item');

        addCell(tr, '').appendChild(div);
        consultTbody.appendChild(tr);

        dropdownLinks.forEach((link) => {
            link.addEventListener('click', (event) => {
                event.preventDefault();
                setStatus(consultation.id_consultation, link.dataset.statut);
            });
        });

    }
    for (const prescription of prescriptions){
        const tr = document.createElement('tr');
        const div = document.createElement('div');
        const button = document.getElementById("drop");

        div.innerHTML = dropDownHtml;
        div.className = 'dropdown';

        const drop = div.querySelector('.dropdown-toggle');
        for (const [key,cell] of Object.entries(prescription)){
            addCell(tr, cell);

        }
        const dropdownLinks = div.querySelectorAll('.dropdown-item');

        addCell(tr,'').appendChild(div);
        prescTbody.appendChild(tr);

        dropdownLinks.forEach((link) => {
            link.addEventListener('click', (event) => {
                event.preventDefault();
                setStatus(consultation.id_consultation, link.dataset.statut);
            });
        });

    }
    for (const diagnostic of diagnostics){
        const tr = document.createElement('tr');
        for (const [key,cell] of Object.entries(diagnostic)){
            addCell(tr, cell);

        }

        diagTbody.appendChild(tr);


    }



}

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
        loadFile();
    }catch (e){
        console.error(e);
        msg.textContent = "Something went wrong";
        msg.classList.add("text-danger");

    }
}
function addCell(tr, text) {
    const td = document.createElement("td");
    td.textContent = text;
    tr.append(td);
    return td;
}

endFollowUp.addEventListener('click', async (e) => {
    try{
        const response = await fetch('/api/doctor/patients/'+id+'/end-followup', {
            method: "POST"
        });
        const data = await response.json();

        if (!response.ok){
            msg.textContent = data.error;
            msg.className = "text-danger";
        }else{
            msg.textContent = "Follow up ended with success";
            msg.className = "text-success";
            bootstrap.Modal.getOrCreateInstance(document.getElementById("consultModal")).hide();
            window.location.href = "/doctor.html";

        }

    }catch (e) {
        msg.textContent = "An error has occurred";
        msg.classList.add("text-danger");
    }
});
loadFile();

