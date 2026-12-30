const APP_CONFIG = {
    SUPABASE_URL: "https://xposdpygdmivhgcbisjl.supabase.co",       // ex. https://xxxxxxxx.supabase.co  (même projet que la plateforme d'enquête)
    SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhwb3NkcHlnZG1pdmhnY2Jpc2psIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY1NzAxMzIsImV4cCI6MjEwMjE0NjEzMn0.dAdRduHZbxGCsoFr6rC72nf8LIYJkZxFNNKNpwv9hqo",  // clé « anon / public » du projet Supabase
    SURVEY_SLUG: "solar-payg-mauritanie-2027",
    // Connexion des superviseurs : un compte « User » par superviseur dans Supabase (Authentication > Users).
    // « email » = e-mail du compte ; le mot de passe n'est JAMAIS écrit ici (vérifié par Supabase).
    // « admin: true » = superviseur principal (MDA-Dv) : seul à pouvoir supprimer un jeu d'hypothèses et à voir les Statistiques.
    // Ces droits sont AUSSI imposés côté base de données (supabase_security.sql) : le navigateur ne fait que les refléter.
    AUTH_USERS: [
        { name: "MDA-Dv",        email: "agwfmhmd@gmail.com",           admin: true },
        { name: "Encadrement", email: "encadrement@gmail.com", admin: false },
        { name: "MDA", email: "i21567.etu@iscae.mr", admin: false },
        { name: "ELHOUSSEIN", email: "elhousseinainina58@gmail.com" },
        { name: "TOUTOU",     email: "toutoukhatri443@gmail.com" },
        { name: "Neine",      email: "mahmoudneine594@gmail.com" },
    ]
};
if(typeof module!=='undefined')module.exports=APP_CONFIG;
