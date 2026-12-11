const SUPABASE_URL = "https://eunrryxtuaxspfhjffuk.supabase.co";
const SUPABASE_KEY = "sb_publishable_Lm7w7oDdTQHniahuXAMywg_tETW3RUH";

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

const MIJN_USER_ID = "1a964131-93fe-4f45-9a1b-5b04299cb2af";

async function controleerLogin() {
    const { data: { session } } = await supabaseClient.auth.getSession();

    isBeheerder = !!session && session.user.id === "1a964131-93fe-4f45-9a1b-5b04299cb2af";

    if (isBeheerder) {
        loginFormulier.style.display = "none";
        boekFormulier.style.display = "block";
        uitlogKnop.style.display = "inline-block";
    } else {
        if (session) {
            await supabaseClient.auth.signOut();
        }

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

    boeken = data;

    // Haal persoonlijke notities alleen op voor de beheerder
    boekNotities = {};

    if (isBeheerder) {
        const { data: notities, error: notitieFout } = await supabaseClient
            .from("boek_notities")
            .select("boek_id, notitie");

        if (notitieFout) {
            console.error(notitieFout);
            alert("De notities konden niet worden opgehaald.");
            return;
        }

        notities.forEach(function(item) {
            boekNotities[item.boek_id] = item.notitie;
        });
    }

    toonBoeken(boeken);
}

loginKnop.addEventListener("click", async function() {
    const email = document.getElementById("loginEmail").value;
    const wachtwoord = document.getElementById("loginWachtwoord").value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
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

    alert("Je bent uitgelogd!");
});
const beheerKnop = document.getElementById("beheerKnop");

beheerKnop.addEventListener("click", function() {
    loginFormulier.style.display = "block";
    boekFormulier.style.display = "none";

    loginFormulier.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
});
let boekNotities = {};
function toonBoeken(lijst) {
    boekenOverzicht.innerHTML = "";
    document.getElementById("aantalBoeken").textContent =
    "Totaal aantal boeken: " + boeken.length;

    lijst.forEach(function(boek) {
        boekenOverzicht.innerHTML += `
            <div class="boek">
                <img src="${boek.kaft}" alt="Boekomslag van ${boek.titel}">
                <h2>${boek.titel}</h2>
                <p>${boek.auteur}</p>
               <div class="boek-status">
    <span
        class="${isBeheerder ? 'status-klikbaar' : ''}"
        ${isBeheerder ? `onclick="wisselBoekStatus(${boek.id}, '${boek.status}')"` : ""}
        title="${isBeheerder ? 'Klik om de status te wijzigen' : ''}"
    >
        ${boek.status === "uitgeleend" ? "🟠" : "🟢"}
    </span>
</div>
${isBeheerder ? `
    <div class="boek-notitie">
        <strong>Mijn notitie:</strong>
        <p>${boekNotities[boek.id] || "Nog geen notitie toegevoegd."}</p>

        <button onclick="bewerkNotitie(${boek.id})">
            Notitie aanpassen
        </button>
    </div>
` : ""}
                ${isBeheerder ? `
                    <button onclick="bewerkBoek(${boek.id})">
                        Bewerken
                    </button>

                    <button onclick="verwijderBoek(${boek.id})">
                        Verwijderen
                    </button>

                ` : ""}
            </div>
        `;
    });
}
async function wisselBoekStatus(boekId, huidigeStatus) {
    if (!isBeheerder) return;

    const nieuweStatus = huidigeStatus === "beschikbaar"
        ? "uitgeleend"
        : "beschikbaar";

    const { error } = await supabaseClient
        .from("boeken")
        .update({ status: nieuweStatus })
        .eq("id", boekId);

    if (error) {
        console.error(error);
        alert("De status kon niet worden aangepast.");
        return;
    }

    const boek = boeken.find(function(item) {
        return item.id === boekId;
    });

    if (boek) {
        boek.status = nieuweStatus;
    }

    toonBoeken(boeken);
}

async function bewerkNotitie(boekId) {
    if (!isBeheerder) return;

    const { data: { user } } = await supabaseClient.auth.getUser();

    if (!user) {
        alert("Je moet ingelogd zijn om notities te bekijken.");
        return;
    }

    const { data, error } = await supabaseClient
        .from("boek_notities")
        .select("notitie")
        .eq("boek_id", boekId)
        .eq("gebruiker_id", user.id)
        .maybeSingle();

    if (error) {
        console.error(error);
        alert("De notitie kon niet worden opgehaald.");
        return;
    }

    const bestaandeNotitie = data ? data.notitie : "";

    const nieuweNotitie = prompt(
        "Jouw persoonlijke notitie:",
        bestaandeNotitie
    );

    if (nieuweNotitie === null) return;

    const { error: opslaanFout } = await supabaseClient
        .from("boek_notities")
        .upsert({
            boek_id: boekId,
            gebruiker_id: user.id,
            notitie: nieuweNotitie,
            aangepast_op: new Date().toISOString()
        }, {
            onConflict: "boek_id,gebruiker_id"
        });

    if (opslaanFout) {
        console.error(opslaanFout);
        alert("De notitie kon niet worden opgeslagen.");
        return;
    }

   boekNotities[boekId] = nieuweNotitie;
toonBoeken(boeken);
alert("Je notitie is opgeslagen! 📚");
}
const toevoegenKnop = document.getElementById("boekToevoegen");

toevoegenKnop.addEventListener("click", async function() {
    const titel = document.getElementById("nieuweTitel").value.trim();
    const auteur = document.getElementById("nieuweAuteur").value.trim();
    const bestand = document.getElementById("nieuweKaft").files[0];

    if (!titel || !auteur || !bestand) {
        alert("Vul de titel en auteur in en kies een afbeelding!");
        return;
    }

    if (!bestand.type.startsWith("image/")) {
        alert("Kies een geldig afbeeldingsbestand.");
        return;
    }

    const bestandsnaam = Date.now() + "_" +
        bestand.name.replace(/[^a-zA-Z0-9._-]/g, "_");

    const { error: uploadFout } = await supabaseClient
        .storage
        .from("boekomslagen")
        .upload(bestandsnaam, bestand);

    if (uploadFout) {
        console.error(uploadFout);
        alert("De afbeelding kon niet worden geüpload.");
        return;
    }

    const { data: urlData } = supabaseClient
        .storage
        .from("boekomslagen")
        .getPublicUrl(bestandsnaam);

    const { error } = await supabaseClient
        .from("boeken")
        .insert([{
            titel: titel,
            auteur: auteur,
            kaft: urlData.publicUrl
        }]);

    if (error) {
        console.error(error);
        alert("Het boek kon niet worden opgeslagen.");
        return;
    }

    document.getElementById("nieuweTitel").value = "";
    document.getElementById("nieuweAuteur").value = "";
    document.getElementById("nieuweKaft").value = "";

    await laadBoeken();

    alert("Je boek is toegevoegd! 📚");
});
function bewerkBoek(id) {
    const boek = boeken.find(function(boek) {
        return boek.id === id;
    });

    if (!boek) {
        alert("Boek niet gevonden.");
        return;
    }

    document.getElementById("bewerkId").value = boek.id;
    document.getElementById("bewerkTitel").value = boek.titel;
    document.getElementById("bewerkAuteur").value = boek.auteur;
    document.getElementById("bewerkKaft").value = boek.kaft;

    document.getElementById("bewerk-formulier").style.display = "block";

    document.getElementById("bewerk-formulier").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}
async function verwijderBoek(id) {
    if (!isBeheerder) {
        alert("Je hebt geen toestemming om boeken te verwijderen.");
        return;
    }

    const bevestiging = confirm(
        "Weet je zeker dat je dit boek wilt verwijderen?"
    );

    if (!bevestiging) {
        return;
    }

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

    alert("Het boek is verwijderd! 📚");
}
const annuleerKnop = document.getElementById("annuleerBewerken");

annuleerKnop.addEventListener("click", function() {
    document.getElementById("bewerk-formulier").style.display = "none";
});
const bewaarKnop = document.getElementById("bewaarWijzigingen");

bewaarKnop.addEventListener("click", async function() {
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
        .update({
            titel: titel,
            auteur: auteur,
            kaft: kaft
        })
        .eq("id", id);

    if (error) {
        console.error(error);
        alert("Het aanpassen is niet gelukt.");
        return;
    }

    document.getElementById("bewerk-formulier").style.display = "none";

    await laadBoeken();

    alert("Je boek is aangepast! 📚");
});
laadBoeken();

const zoekbalk = document.getElementById("zoekbalk");
const sorteerMenu = document.getElementById("sorteerMenu");
const statusFilter = document.getElementById("statusFilter");

function filterEnSorteerBoeken() {
    const zoekwoord = zoekbalk.value.toLowerCase();

    let gevondenBoeken = boeken.filter(function(boek) {
    const pastBijZoekwoord =
        boek.titel.toLowerCase().includes(zoekwoord) ||
        boek.auteur.toLowerCase().includes(zoekwoord);

    const gekozenStatus = statusFilter.value;

    const pastBijStatus =
        gekozenStatus === "alle" ||
        boek.status === gekozenStatus;

    return pastBijZoekwoord && pastBijStatus;
});

    const sorteermethode = sorteerMenu.value;

    if (sorteermethode === "titel") {
        gevondenBoeken.sort(function(a, b) {
            return a.titel.localeCompare(b.titel, "nl");
        });
    }

    if (sorteermethode === "auteur") {
        gevondenBoeken.sort(function(a, b) {
            const achternaamA = a.auteur.trim().split(" ").pop();
            const achternaamB = b.auteur.trim().split(" ").pop();

            return achternaamA.localeCompare(achternaamB, "nl");
        });
    }

    toonBoeken(gevondenBoeken);
}

zoekbalk.addEventListener("input", filterEnSorteerBoeken);
sorteerMenu.addEventListener("change", filterEnSorteerBoeken);
statusFilter.addEventListener("change", filterEnSorteerBoeken);
const scanKnop = document.getElementById("scanKnop");
const scannerElement = document.getElementById("scanner");
const scanMelding = document.getElementById("scanMelding");

let isbnScanner = null;

scanKnop.addEventListener("click", async function() {
    scannerElement.style.display = "block";
    scanMelding.textContent = "Camera wordt geopend...";

    scanKnop.disabled = true;

    isbnScanner = new Html5Qrcode("scanner");

    try {
        await isbnScanner.start(
            { facingMode: "environment" },
            {
                fps: 10,
                qrbox: { width: 250, height: 150 },
                formatsToSupport: [
                    Html5QrcodeSupportedFormats.EAN_13
                ]
            },
            async function(gescandeCode) {
                await isbnScanner.stop();

                scannerElement.style.display = "none";
                scanKnop.disabled = false;

                await zoekBoekOpISBN(gescandeCode);
            }
        );
    } catch (error) {
        console.error(error);

        scanMelding.textContent =
            "De camera kon niet worden geopend.";

        scannerElement.style.display = "none";
        scanKnop.disabled = false;
    }
});

async function zoekBoekOpISBN(isbn) {
    scanMelding.textContent = "Boekgegevens worden opgezocht...";

    try {
        const schoonISBN = isbn.replace(/[^0-9X]/gi, "");

        let resultaat = { items: [] };

        // Eerst proberen via Google Books
        try {
            const antwoord = await fetch(
                `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent("isbn:" + schoonISBN)}&maxResults=5`
            );

            if (antwoord.ok) {
                resultaat = await antwoord.json();
            }
        } catch (error) {
            console.log("Google Books is tijdelijk niet beschikbaar.");
        }

        // Gegevens gevonden via Google Books
        if (resultaat.items && resultaat.items.length > 0) {
            const boek = resultaat.items[0].volumeInfo;

            document.getElementById("nieuweTitel").value =
                boek.title || "";

            document.getElementById("nieuweAuteur").value =
                boek.authors ? boek.authors.join(", ") : "";

            document.getElementById("nieuweKaft").value =
                boek.imageLinks?.thumbnail?.replace("http://", "https://") || "";

            scanMelding.textContent =
                "Boek gevonden! Controleer de gegevens en voeg het boek toe. 📚";

            return;
        }

        // Tweede poging via Open Library
        let tweedeResultaat = {};

        try {
            const tweedeAntwoord = await fetch(
                `https://openlibrary.org/api/books?bibkeys=ISBN:${schoonISBN}&format=json&jscmd=data`
            );

            if (tweedeAntwoord.ok) {
                tweedeResultaat = await tweedeAntwoord.json();
            }
        } catch (error) {
            console.log("Open Library is tijdelijk niet beschikbaar.");
        }

        const boekSleutel = `ISBN:${schoonISBN}`;

        if (!tweedeResultaat[boekSleutel]) {
            const bolLink =
                "https://www.bol.com/nl/nl/s/?searchtext=" +
                encodeURIComponent(schoonISBN);

            scanMelding.innerHTML =
                'Boek niet automatisch gevonden. ' +
                '<a href="' + bolLink + '" target="_blank" rel="noopener">' +
                'Zoek dit ISBN op bij bol.com</a>. ' +
                'Vul de gegevens daarna handmatig in.';

            return;
        }

        // Gegevens gevonden via Open Library
        const boek = tweedeResultaat[boekSleutel];

        document.getElementById("nieuweTitel").value =
            boek.title || "";

        document.getElementById("nieuweAuteur").value =
            boek.authors
                ? boek.authors.map(auteur => auteur.name).join(", ")
                : "";

        document.getElementById("nieuweKaft").value =
            boek.cover?.large || boek.cover?.medium || "";

        scanMelding.textContent =
            "Boek gevonden! Controleer de gegevens en voeg het boek toe. 📚";

    } catch (error) {
        console.error(error);

        scanMelding.textContent =
            "Er ging iets mis bij het opzoeken van het boek.";
    }
}