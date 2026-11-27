
const boeken = [
    {
        titel: "De jacht op de afgepakte sterren",
        auteur: "Jacques Vriens",
        kaft: "covers/boek1.jpg.jpg"
    },
    {
        titel: "Het geheim van de verliefde hulpkok",
        auteur: "Jacques Vriens",
        kaft: "covers/boek2.jpg"
    }
];

const boekenOverzicht = document.getElementById("boeken");

const opgeslagenBoeken = localStorage.getItem("mijnBoeken");

if (opgeslagenBoeken !== null) {
    boeken.splice(0, boeken.length, ...JSON.parse(opgeslagenBoeken));
}

function toonBoeken(lijst) {
    boekenOverzicht.innerHTML = "";

    lijst.forEach(function(boek) {
        const index = boeken.indexOf(boek);

        boekenOverzicht.innerHTML += `
            <div class="boek">
                <img src="${boek.kaft}" alt="Boekomslag van ${boek.titel}">
                <h2>${boek.titel}</h2>
                <p>${boek.auteur}</p>
                <button onclick="verwijderBoek(${index})">
                    Verwijderen
                </button>
                <button onclick="bewerkBoek(${index})">
                    Bewerken
                </button>
            </div>
        `;
    });
}

toonBoeken(boeken);

const zoekbalk = document.getElementById("zoekbalk");

zoekbalk.addEventListener("input", function() {
    const zoekwoord = zoekbalk.value.toLowerCase();

    const gevondenBoeken = boeken.filter(function(boek) {
        return boek.titel.toLowerCase().includes(zoekwoord) ||
               boek.auteur.toLowerCase().includes(zoekwoord);
    });

    toonBoeken(gevondenBoeken);
});

const toevoegenKnop = document.getElementById("boekToevoegen");

toevoegenKnop.addEventListener("click", function() {
    const titel = document.getElementById("nieuweTitel").value;
    const auteur = document.getElementById("nieuweAuteur").value;
    const kaft = document.getElementById("nieuweKaft").value;

    if (titel === "" || auteur === "" || kaft === "") {
        alert("Vul alle vakjes in!");
        return;
    }

    const nieuwBoek = {
        titel: titel,
        auteur: auteur,
        kaft: kaft
    };

    boeken.push(nieuwBoek);
    localStorage.setItem("mijnBoeken", JSON.stringify(boeken));

    toonBoeken(boeken);

    document.getElementById("nieuweTitel").value = "";
    document.getElementById("nieuweAuteur").value = "";
    document.getElementById("nieuweKaft").value = "";

    alert("Je boek is toegevoegd!");
});

function verwijderBoek(index) {
    const bevestiging = confirm("Weet je zeker dat je dit boek wilt verwijderen?");

    if (bevestiging) {
        boeken.splice(index, 1);
        localStorage.setItem("mijnBoeken", JSON.stringify(boeken));
        toonBoeken(boeken);
    }
}

function bewerkBoek(index) {
    const boek = boeken[index];

    const nieuweTitel = prompt("Nieuwe titel:", boek.titel);

    if (nieuweTitel === null || nieuweTitel.trim() === "") {
        return;
    }

    const nieuweAuteur = prompt("Nieuwe auteur:", boek.auteur);

    if (nieuweAuteur === null || nieuweAuteur.trim() === "") {
        return;
    }

    boek.titel = nieuweTitel.trim();
    boek.auteur = nieuweAuteur.trim();

    localStorage.setItem("mijnBoeken", JSON.stringify(boeken));
    toonBoeken(boeken);
}
