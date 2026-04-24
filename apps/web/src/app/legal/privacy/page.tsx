export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 prose">
      <h1>Politique de confidentialité</h1>
      <p>
        Le réseau Alumni 2iE & EIER-ESTHER (Chapitre Côte d&rsquo;Ivoire) traite vos données personnelles
        conformément au Règlement Général sur la Protection des Données (RGPD).
      </p>
      <h2>Données collectées</h2>
      <ul>
        <li>Identité et coordonnées : nom, prénom, e-mail, téléphone (optionnel).</li>
        <li>Cursus académique : programme, année de diplôme, domaine d&rsquo;études.</li>
        <li>Informations professionnelles : titre, employeur, ville, pays.</li>
      </ul>
      <h2>Confidentialité par défaut</h2>
      <p>
        Conformément aux recommandations critiques du cahier des charges, le téléphone et l&rsquo;e-mail
        sont <strong>masqués par défaut</strong>. Vous gardez le contrôle total sur la visibilité de vos
        coordonnées (Tous les membres / Mes connexions / Masqué). L&rsquo;adresse e-mail brute n&rsquo;est jamais
        affichée dans l&rsquo;annuaire ; le contact se fait via un système de message à travers la plateforme.
      </p>
      <h2>Vos droits RGPD</h2>
      <p>
        Vous pouvez à tout moment exporter vos données (<code>POST /me/export</code>) ou demander leur
        effacement (<code>POST /me/delete</code>) depuis la page Profil.
      </p>
      <h2>Hébergement</h2>
      <p>Les données sont hébergées en zone UE (RGPD).</p>
    </main>
  );
}
