const msg = document.getElementById("info");
const params = new URLSearchParams(window.location.search);
const id = Number(params.get("id"));
const endFollowUp = document.getElementById("endFollowUp");
const confirmEnd = document.getElementById("confirmEnd");
const form = document.getElementById("prescribe-form");
const formMsg = document.getElementById("form-message");
const consultSelect = document.getElementById("consultation-select");
const medicamentSelect = document.getElementById("medicament-select");
const allergiesDiv = document.getElementById("rx-allergies");
const treatmentsUl = document.getElementById("rx-treatments");
const prescribeOpen = document.getElementById("prescribe-open")
const interactionAlert = document.getElementById("interaction-alert");
const prescribeSubmit = document.getElementById("prescribe-submit");
const GRAVITY_TEXT = {
    mineure: "minor",
    moderee: "moderate",
    majeure: "major",
    "contre-indiquee": "contra-indicated"
}
const PRESCRIPTION_TEXT = {
    active: "Active", terminee: "Finished", annulee: "Cancelled"
};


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




function clearAlert(){
    interactionAlert.className = "mb-3 alert d-none";
    interactionAlert.replaceChildren();
    prescribeSubmit.disabled = false;
    prescribeSubmit.textContent = "Prescribe";
}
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

async function loadMedicament(){
    try {
        const response = await fetch("/api/doctor/medicaments");
        const data = await response.json();
        if (!response.ok){
            formMsg.textContent = data.error;
        }
        else{
            for (const medicament of data){
                const option = document.createElement("option");
                option.value = medicament.id_medicament
                option.textContent = medicament.nom + " " + medicament.dosage_reference;
                medicamentSelect.appendChild(option);
            }

        }

    }catch (e) {
        console.error(e);
        formMsg.textContent = "An error has occurred";
    }
}

function stopButton(prescription, statut, text) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-sm btn-outline-secondary";
    button.textContent = text;
    button.addEventListener('click', () => {
        stopPrescription(prescription.id_prescription, statut);
    });
    return button;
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
    treatmentsUl.replaceChildren();


    patientName.textContent = title + patient.nom + " " + patient.prenom;
    patientMeta.textContent = patient.numero_dossier + " · Access: " + access_levels[access];
    confirmEnd.textContent = "You are sure you want to end the follow up with " + patientName.textContent;
    if (patient.allergies) {
        Allergies.textContent = "Allergies: " + patient.allergies;
        Allergies.classList.remove("d-none");
        allergiesDiv.textContent = "Allergies: " + patient.allergies;
        allergiesDiv.classList.remove("d-none");

    } else {
        allergiesDiv.classList.add("d-none");
        Allergies.classList.add("d-none");
    }

    for (const [key,value] of Object.entries(patient))   {
        const unallowedKeys = ["id_patient","nom", "prenom", "allergies", "numero_dossier"];
        if (!unallowedKeys.includes(key)){
            const li = document.createElement('li');
            const strong = document.createElement("strong");

            if (key === "antecedents_medicaux"){
                strong.textContent = "History: ";
                li.append(strong, value || "None");

            }
            else {
                strong.textContent = INFO_LABELS[key] + ": ";
                li.append(strong, value);
            }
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
        treatmentsUl.appendChild(li.cloneNode(true));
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
    consultSelect.replaceChildren();
    const htmlOption = `<option value="" disabled selected>Select the consultation</option>`
    consultSelect.innerHTML = htmlOption;
    const myConsultFiltred = consultations.filter((c) => c.mine && c.statut === "realisee");
    for (const c of myConsultFiltred){
        const option = document.createElement("option");
        option.value = c.id_consultation;
        option.textContent = c.date_heure_consultation.slice(0, 10) + " · " + c.motif;
        consultSelect.appendChild(option);
    }
    prescribeOpen.disabled = myConsultFiltred.length === 0 || access === "lecture";
    for (const prescription of prescriptions){
        const tr = document.createElement('tr');
        for (const [key,cell] of Object.entries(prescription)){
            addCell(tr, key === "statut" ? PRESCRIPTION_TEXT[cell] : cell);
        }
        const action = addCell(tr, '');
        if (prescription.statut === "active" && access !== "lecture") {
            const box = document.createElement("div");
            box.className = "d-flex gap-1";
            box.append(stopButton(prescription, "terminee", "Finished"), stopButton(prescription, "annulee", "Cancel"));
            action.appendChild(box);
        }
        prescTbody.appendChild(tr);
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
async function stopPrescription(prescriptionId, statut) {
    try {
        const response = await fetch("/api/doctor/prescriptions/" + prescriptionId, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ statut: statut })
        });
        const data = await response.json();
        if (!response.ok) {
            msg.textContent = data.error;
            msg.className = "text-danger";
            return;
        }
        loadFile();
    } catch (e) {
        console.error(e);
        msg.textContent = "Something went wrong";
        msg.className = "text-danger";
    }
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
            window.location.href = "/doctor.html";

        }

    }catch (e) {
        msg.textContent = "An error has occurred";
        msg.classList.add("text-danger");
    }
});


form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formMsg.replaceChildren();
    const data = Object.fromEntries(new FormData(form));
    try{
        const response = await fetch("/api/doctor/prescriptions", {
            method:"POST",
            headers: {"Content-Type":"application/json"},
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (!response.ok){
            formMsg.textContent = result.error;
            return;
        }
        bootstrap.Modal.getOrCreateInstance(document.getElementById("prescribeModal")).hide();
        form.reset();
        clearAlert();
        msg.textContent = "Operation successful";
        msg.className = "text-success";
        loadFile();
    }catch (e) {
        console.error(e);
        formMsg.textContent = "An error has occurred";
    }

});

medicamentSelect.addEventListener('change', async (e) => {
   const url = "/api/doctor/interactions?patient=" + id + "&medicament=" + medicamentSelect.value;
   try{
       clearAlert();
       const response = await fetch(url);
       const data = await response.json();
       if (!response.ok){
           formMsg.textContent = data.error;
           return;
       }
       if (data.length === 0) interactionAlert.classList.add("d-none");
       else{
           const strong = document.createElement("strong");
           const ul = document.createElement("ul");
           const blocked = data.some((row) => row.gravite === "contre-indiquee");
           if (blocked) prescribeSubmit.disabled = true;
           else prescribeSubmit.textContent = "Prescribe anyway";
           strong.textContent = blocked
               ? "Contra-indicated: this drug cannot be prescribed."
               : "Warning: known interaction.";
           interactionAlert.className = blocked ? "mb-3 alert alert-danger" : "mb-3 alert alert-warning";
           for (const row of data){
               const li = document.createElement("li");
               li.textContent = "With " + row.medicament + ' ('+row.gravite+'): '+row.description+". Precaution: "+ row.precaution;
               ul.appendChild(li);
           }
           interactionAlert.append(strong,ul);
       }

   }catch (e) {
       console.error(e);
       formMsg.textContent = "An error has occurred";

   }

});

loadFile();
loadMedicament();

