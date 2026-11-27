
const SUPABASE_URL = "https://eunrryxtuaxspfhjffuk.supabase.co";
const SUPABASE_KEY = ""sb_publishable_Lm7w7oDdTQHniahuXAMywg_tETW3RUH";
const MIJN_USER_ID = "1a964131-93fe-4f45-9a1b-5b04299cb2af";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let boeken = [];
let isBeheerder = false;

const boekenOverzicht = document.getElementById("boeken");
const boekFormulier = document.getElementById("boek-formulier");
const loginFormulier = document.getElementById("login-formulier");
const loginKnop = document.getElementById("loginKnop");
const uitlogKnop = document.getElementById("uitlogKnop");

async function controleerLogin() {
    const { data: { session } } = await supabaseClient.auth.getSession();

    isBeheerder = !!session && session.user.id === 1a964131-93fe-4f45-9a1b-5b04299cb2af;

    if (isBeheerder) {
        loginFormulier.style.display = "none";
        boekFormulier.style.display = "block";
        uitlogKnop.style.display = "inline-block";
    } else {
        if (session) await supabaseClient.auth.signOut();

        loginFormulier.style.display = "block";
        boekFormulier.style.display = "none";
        uitlogKnop.style.display = "none";
    }
}

async function laadBoeken() {
    const { data, error } = await supabaseClient
        .from("boeken")
        .select("*")
        .order("id");

    if (error) {
        console.error("Fout bij ophalen van boeken:", error);
        alert("De boeken konden niet worden opgehaald.");
        return;
    }

    boeken = data || [];
    toonBoeken(boeken);
}

function toonBoeken(lijst) {
    boekenOverzicht.innerHTML = "";

    lijst.forEach(function(boek) {
        boekenOverzicht.innerHTML += `
            <div class="boek">
                <img src="${boek.kaft.replace("Covers/", "covers/")}" alt="Boekomslag van ${boek.titel}">
                <h2>${boek.titel}</h2>
                <p>${boek.auteur}</p>
                ${isBeheerder ? `
                    <button onclick="bewerkBoek(${boek.id})">Bewerken</button>
                    <button onclick="verwijderBoek(${boek.id})">Verwijderen</button>
                ` : ""}
            </div>
        `;
    });
}

loginKnop.addEventListener("click", async function() {
    const email = document.getElementById("loginEmail").value;
    const wachtwoord = document.getElementById("loginWachtwoord").value;

    const { error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: wachtwoord
    });

    if (error) {
        document.getElementById("loginMelding").textContent =
            "Inloggen mislukt. Controleer je gegevens.";
        return;
    }

    await controleerLogin();
    toonBoeken(boeken);

    document.getElementById("loginMelding").textContent = "";
    document.getElementById("loginWachtwoord").value = "";
});

uitlogKnop.addEventListener("click", async function() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Uitloggen is niet gelukt.");
        return;
    }

    isBeheerder = false;
    boekFormulier.style.display = "none";
    loginFormulier.style.display = "none";
    uitlogKnop.style.display = "none";
    toonBoeken(boeken);
});

document.getElementById("beheerKnop").addEventListener("click", function() {
    loginFormulier.style.display = "block";
    boekFormulier.style.display = "none";
    loginFormulier.scrollIntoView({ behavior: "smooth", block: "center" });
});

document.getElementById("boekToevoegen").addEventListener("click", async function() {
    if (!isBeheerder) return;

    const titel = document.getElementById("nieuweTitel").value.trim();
    const auteur = document.getElementById("nieuweAuteur").value.trim();
    const kaft = document.getElementById("nieuweKaft").value.trim();

    if (!titel || !auteur || !kaft) {
        alert("Vul alle vakjes in!");
        return;
    }

    const { error } = await supabaseClient.from("boeken").insert([
        { titel, auteur, kaft }
    ]);

    if (error) {
        console.error(error);
        alert("Het boek kon niet worden toegevoegd.");
        return;
    }

    document.getElementById("nieuweTitel").value = "";
    document.getElementById("nieuweAuteur").value = "";
    document.getElementById("nieuweKaft").value = "";

    await laadBoeken();
    alert("Je boek is toegevoegd! 📚");
});

function bewerkBoek(id) {
    if (!isBeheerder) return;

    const boek = boeken.find(boek => boek.id === id);
    if (!boek) return;

    document.getElementById("bewerkId").value = boek.id;
    document.getElementById("bewerkTitel").value = boek.titel;
    document.getElementById("bewerkAuteur").value = boek.auteur;
    document.getElementById("bewerkKaft").value = boek.kaft;
    document.getElementById("bewerk-formulier").style.display = "block";
}

async function verwijderBoek(id) {
    if (!isBeheerder) return;

    if (!confirm("Weet je zeker dat je dit boek wilt verwijderen?")) return;

    const { error } = await supabaseClient
        .from("boeken")
        .delete()
        .eq("id", id);

    if (error) {
        console.error(error);
        alert("Het verwijderen is niet gelukt.");
        return;
    }

    await laadBoeken();
}

document.getElementById("annuleerBewerken").addEventListener("click", function() {
    document.getElementById("bewerk-formulier").style.display = "none";
});

document.getElementById("bewaarWijzigingen").addEventListener("click", async function() {
    if (!isBeheerder) return;

    const id = document.getElementById("bewerkId").value;
    const titel = document.getElementById("bewerkTitel").value.trim();
    const auteur = document.getElementById("bewerkAuteur").value.trim();
    const kaft = document.getElementById("bewerkKaft").value.trim();

    if (!titel || !auteur || !kaft) {
        alert("Vul alle vakjes in!");
        return;
    }

    const { error } = await supabaseClient
        .from("boeken")
        .update({ titel, auteur, kaft })
        .eq("id", id);

    if (error) {
        console.error(error);
        alert("Het aanpassen is niet gelukt.");
        return;
    }

    document.getElementById("bewerk-formulier").style.display = "none";
    await laadBoeken();
});

document.getElementById("zoekbalk").addEventListener("input", function() {
    const zoekwoord = this.value.toLowerCase();

    const gevondenBoeken = boeken.filter(function(boek) {
        return boek.titel.toLowerCase().includes(zoekwoord) ||
               boek.auteur.toLowerCase().includes(zoekwoord);
    });

    toonBoeken(gevondenBoeken);
});

async function startWebsite() {
    await controleerLogin();
    await laadBoeken();
}

startWebsite();
