// French texts — the reference dictionary. en.ts and ar.ts must have exactly the same keys.
export const fr = {
  meta: { locale: 'fr_TN', dir: 'ltr', name: 'Français', short: 'FR' },

  nav: {
    home: 'Accueil',
    services: 'Services',
    about: 'À propos',
    contact: 'Contact',
    track: 'Suivre une demande',
    cta: 'Signaler une panne',
    menu: 'Ouvrir le menu',
    close: 'Fermer le menu',
    skip: 'Aller au contenu',
  },

  common: {
    call: 'Appeler',
    whatsapp: 'WhatsApp',
    email: 'E-mail',
    learnMore: 'En savoir plus',
    backHome: 'Retour à l’accueil',
    optional: 'facultatif',
    themeToLight: 'Passer en mode clair',
    themeToDark: 'Passer en mode sombre',
    language: 'Langue',
    years: 'ans',
  },

  hero: {
    eyebrow: 'Réparation & maintenance de machines CNC · Tunisie',
    title1: 'Machine CNC à l’arrêt ?',
    title2: 'On la remet en production.',
    lead:
      'Diagnostic, réparation, maintenance et programmation de machines CNC et de machines industrielles. Mongi Bey intervient chez vous, partout en Tunisie, sur la partie électrique comme sur la partie logicielle.',
    primary: 'Signaler une panne',
    secondary: 'Appeler maintenant',
    badges: ['Plus de 15 ans d’expérience', 'Électrique, électronique & logiciel', 'Intervention sur site'],
    sceneHint: 'Faites glisser pour tourner la machine',
    play3d: 'Voir la machine en 3D animée',
    sceneLabel: 'Animation 3D : une broche CNC grave le mot CNC dans un bloc d’aluminium.',
    scroll: 'Découvrir',
  },

  stats: [
    { value: 15, suffix: '+', label: 'années d’expérience en maintenance CNC' },
    { value: 9, suffix: '', label: 'familles de machines prises en charge' },
    { value: 7, suffix: '', label: 'services, du dépannage à la formation' },
    { value: 1, suffix: '', label: 'interlocuteur unique : l’expert lui-même' },
  ],

  home: {
    servicesTitle: 'Tout ce dont vos machines ont besoin',
    servicesLead: 'Du dépannage urgent à la formation de vos opérateurs, avec un seul interlocuteur.',
    machinesTitle: 'CNC, laser, presses, injection… et bien plus',
    machinesLead: 'Nous intervenons sur la partie électrique, électronique et logicielle de tout votre parc machines.',
    machinesCredits: 'Photos d’illustration : Wikimedia Commons (auteur et licence indiqués sur chaque photo).',
    aboutTitle: 'Vous parlez directement à l’expert',
    signature: 'Fondateur de CNC Service',
  },
  servicesSection: {
    eyebrow: 'Nos services',
    title: 'Un seul expert, du diagnostic à la remise en route',
    lead:
      'Réparation, maintenance, installation, reconditionnement, transfert et programmation : nous prenons en charge vos machines sur tout leur cycle de vie.',
    all: 'Voir tous les services',
    ask: 'Demander cette intervention',
  },

  services: {
    repair: {
      title: 'Dépannage & réparation',
      short: 'Recherche de panne méthodique et réparation sur site, que le problème soit électrique, électronique ou logiciel.',
      points: ['Pannes matérielles et logicielles', 'Armoires électriques et câblage', 'Alarmes de la commande numérique'],
    },
    maintenance: {
      title: 'Maintenance préventive',
      short: 'Des interventions planifiées pour prévenir les pannes et garantir la fiabilité et la sécurité de vos équipements.',
      points: ['Contrôles réguliers', 'Moins d’arrêts imprévus', 'Équipements plus sûrs'],
    },
    installation: {
      title: 'Installation, transfert & mise en marche',
      short: 'Installation de nouvelles machines, transfert d’un site à l’autre, réassemblage et mise en service sécurisée.',
      points: ['Installation et raccordement électrique', 'Démontage, transfert et réassemblage', 'Mise en marche contrôlée, étape par étape'],
    },
    programming: {
      title: 'Programmation d’usinage',
      short: 'Programmes d’usinage sur mesure et transfert de fichiers vers vos machines, pour l’usinage comme pour le routage.',
      points: ['Programmes adaptés à vos pièces', 'Transfert de fichiers d’usinage et de routage', 'Optimisation des cycles'],
    },
    parameters: {
      title: 'Réglage des paramètres & références',
      short: 'Ajustement précis des paramètres machine et des références pour retrouver précision et répétabilité.',
      points: ['Paramètres machine', 'Références et origines', 'Contrôle de la précision'],
    },
    retrofit: {
      title: 'Reconditionnement',
      short: 'Remise à niveau personnalisée de vos machines pour leur offrir une seconde vie, adaptée à vos besoins.',
      points: ['Diagnostic complet de la machine', 'Remise en état ciblée', 'Optimisation selon vos besoins'],
    },
    training: {
      title: 'Formation des opérateurs',
      short: 'Formations personnalisées pour que vos opérateurs maîtrisent leurs machines et gagnent en efficacité.',
      points: ['Programme adapté à votre équipe', 'Sur vos propres machines', 'Bonnes pratiques et sécurité'],
    },
  },

  machinesSection: {
    eyebrow: 'Machines prises en charge',
    title: 'CNC et bien plus : toutes vos machines industrielles',
    lead: 'Commande numérique, armoire électrique, mécanique de précision : nous intervenons sur l’ensemble de votre parc.',
    notListed: 'Votre machine n’est pas dans la liste ? Décrivez-la-nous, nous vous dirons honnêtement si nous pouvons intervenir.',
    report: 'Signaler une panne sur cette machine',
  },

  machines: {
    cnc_lathe: { name: 'Tours CNC', desc: 'Tours à commande numérique, toutes tailles.' },
    cnc_milling: { name: 'Fraiseuses CNC', desc: 'Fraiseuses verticales et horizontales.' },
    machining_center: { name: 'Centres d’usinage', desc: 'Centres d’usinage 3 axes et plus.' },
    cnc_router: { name: 'Routeurs CNC', desc: 'Machines de découpe bois, plastique, aluminium.' },
    laser_plasma: { name: 'Laser & plasma', desc: 'Machines de découpe et de gravure.' },
    press: { name: 'Presses industrielles', desc: 'Presses mécaniques et hydrauliques.' },
    injection: { name: 'Presses à injection', desc: 'Injection plastique.' },
    production_line: { name: 'Lignes de production', desc: 'Convoyeurs et lignes automatisées.' },
    other: { name: 'Autres machines', desc: 'Toute machine industrielle avec armoire électrique.' },
  },

  process: {
    eyebrow: 'Comment ça marche',
    title: 'De la panne à la remise en production, en 4 étapes',
    steps: [
      { title: 'Vous signalez la panne', text: 'En ligne en 2 minutes, par téléphone ou WhatsApp. Ajoutez des photos et le code alarme si vous l’avez.' },
      { title: 'Pré-diagnostic', text: 'Mongi Bey étudie les informations et vous rappelle pour préciser le problème et organiser l’intervention.' },
      { title: 'Intervention', text: 'Recherche de panne méthodique et réparation sur site, côté électrique comme côté logiciel.' },
      { title: 'Remise en production', text: 'Essais, réglages et conseils pour éviter que la panne ne revienne. Vous suivez chaque étape en ligne.' },
    ],
  },

  workSection: {
    eyebrow: 'Sur le terrain',
    title: 'De vraies interventions, pas des photos de catalogue',
    lead: 'Armoires électriques, commandes numériques et machines : quelques images de notre travail.',
    prev: 'Image précédente',
    next: 'Image suivante',
  },

  gallery: {
    title: 'Nos réalisations',
    lead: 'Armoires électriques, cartes de commande, variateurs et machines : des photos prises lors de nos interventions et dans notre atelier.',
    real: 'Intervention réelle',
    illustration: 'Photo d’illustration',
    credit: 'Photo',
    filters: { all: 'Tout', electrical: 'Armoires électriques', controls: 'Commandes numériques', machines: 'Machines', workshop: 'Atelier' },
    open: 'Agrandir la photo',
    close: 'Fermer',
    prev: 'Précédente',
    next: 'Suivante',
    captions: {
      'work-cabinet-wiring': 'Câblage d’une armoire électrique de machine',
      'work-terminal-blocks': 'Borniers et câblage repérés',
      'work-drive-boards': 'Cartes de commande et variateurs d’axes',
      'work-servo-drives': 'Armoire de variateurs ouverte pour diagnostic',
      'work-cnc-lathes': 'Tours CNC en atelier de production',
      'work-machining-center': 'Centre d’usinage vertical',
      'work-control-panel': 'Pupitre de commande numérique',
      'work-control-panel-old': 'Intervention sur une commande numérique ancienne génération',
      'work-electronics-bench': 'Réparation de composants électroniques',
      'machine-cnc-router': 'Routeur CNC',
      'stock-machining-center-robot': 'Centre d’usinage CNC chargé par un robot',
      'stock-milling-spindle': 'Broche de fraiseuse CNC en cours d’usinage',
      'stock-cnc-turning-center': 'Tour CNC (centre de tournage)',
      'stock-laser-head': 'Tête de découpe laser CNC',
      'stock-machining-center-dmu': 'Centre d’usinage 5 axes',
      'stock-cnc-control-panel': 'Pupitre de commande numérique',
      'stock-laser-cutting-machine': 'Machine de découpe laser de tôle',
      'stock-cnc-nesting-router': 'Routeur CNC de découpe de panneaux',
      'stock-wood-machining-center': 'Centre d’usinage CNC pour le bois',
      'stock-injection-molding': 'Presse à injecter avec robot de déchargement',
      'stock-milling-dro': 'Réglage d’une fraiseuse sur visualisation numérique',
      'mongi-bey-portrait': 'Mongi Bey, fondateur de CNC Service',
    } as Record<string, string>,
  },

  about: {
    portraitCaption: 'Mongi Bey, fondateur de CNC Service',
    eyebrow: 'Qui sommes-nous',
    title: 'Mongi Bey, l’expert derrière CNC Service',
    teaser:
      'Plus de 15 ans à remettre en marche des machines CNC et industrielles. Avec CNC Service, vous parlez directement à celui qui intervient : pas d’intermédiaire, pas de perte d’information.',
    more: 'Découvrir notre histoire',
    commitmentTitle: 'Notre engagement',
    commitment: 'Une machine à l’arrêt, c’est une production perdue. Notre travail : la remettre en route rapidement et durablement.',
    pageTitle: 'À propos de CNC Service',
    story: [
      'CNC SERVICE est votre partenaire de confiance pour la réparation, la maintenance, l’installation, le reconditionnement, le transfert et la programmation de vos machines à commande numérique.',
      'Forts de plus de 15 ans d’expérience dans la maintenance CNC, notamment dans la programmation et le transfert de fichiers d’usinage et de routage, nous intervenons avec expertise sur tous vos problèmes, qu’ils soient d’ordre matériel ou logiciel.',
      'Nous proposons également des formations personnalisées pour les opérateurs de machines afin de maximiser leurs compétences et leur efficacité.',
      'En plus de la maintenance, nous sommes spécialisés dans le reconditionnement personnalisé de vos machines, leur offrant ainsi une seconde vie, et nous vous accompagnons dans leur optimisation selon vos besoins.',
    ],
    valuesTitle: 'Notre façon de travailler',
    values: [
      { title: 'Le diagnostic d’abord', text: 'Comprendre la cause réelle avant de remplacer quoi que ce soit.' },
      { title: 'Un interlocuteur unique', text: 'Vous parlez directement à l’expert qui intervient sur votre machine.' },
      { title: 'Transparence', text: 'Vous savez ce qui est fait, pourquoi, et vous suivez votre demande en ligne.' },
      { title: 'Transmission', text: 'Nous formons vos équipes pour qu’elles gagnent en autonomie.' },
    ],
    zoneTitle: 'Où intervenons-nous ?',
    zoneText: 'Basés à Bir El Bey (Hammam Lif, Ben Arous), nous intervenons sur site chez nos clients industriels. Contactez-nous pour connaître les conditions d’intervention dans votre région.',
  },

  faqSection: {
    eyebrow: 'Questions fréquentes',
    title: 'Vous vous posez sans doute ces questions',
    items: [
      { q: 'Sur quelles machines intervenez-vous ?', a: 'Tours et fraiseuses CNC, centres d’usinage, routeurs, machines laser et plasma, presses, presses à injection, lignes de production et, plus largement, toute machine industrielle équipée d’une armoire électrique.' },
      { q: 'Intervenez-vous partout en Tunisie ?', a: 'Oui. Basé à Bir El Bey (Ben Arous), Mongi Bey se déplace sur site dans toute la Tunisie : Tunis, Ariana, Ben Arous, Manouba, Nabeul, Zaghouan, Bizerte, Béja, Sousse, Monastir, Mahdia, Sfax, Kairouan, Gabès et ailleurs.' },
      { q: 'Réparez-vous les pannes électriques et logicielles ?', a: 'Oui. Nous intervenons aussi bien sur la partie matérielle (armoires électriques, câblage, composants) que sur la partie logicielle (paramètres, références, programmes, transfert de fichiers).' },
      { q: 'Comment signaler une panne ?', a: 'Remplissez le formulaire en ligne (2 minutes, photos possibles), appelez le +216 98 209 018 ou écrivez sur WhatsApp au +216 99 209 018. Vous recevez un numéro de suivi par e-mail.' },
      { q: 'Ma production est arrêtée, que faire ?', a: 'Indiquez « Production à l’arrêt » dans le formulaire ou appelez directement : les machines à l’arrêt sont traitées en priorité.' },
      { q: 'Proposez-vous des formations ?', a: 'Oui, des formations personnalisées pour vos opérateurs, sur vos propres machines, pour gagner en autonomie et en efficacité.' },
      { q: 'Comment suivre ma demande ?', a: 'Avec votre numéro de suivi (CNC-XXXXXX) et l’e-mail ou le téléphone utilisé, sur la page « Suivre une demande ».' },
    ],
  },

  cta: {
    title: 'Une machine en panne en ce moment ?',
    text: 'Décrivez le problème en 2 minutes : vous recevez un numéro de suivi et Mongi Bey vous rappelle.',
    primary: 'Signaler une panne',
    whatsapp: 'Écrire sur WhatsApp',
  },

  contact: {
    eyebrow: 'Contact',
    title: 'Parlons de votre machine',
    pageLead: 'Une question, un devis ou une panne ? Appelez, écrivez sur WhatsApp ou par e-mail : Mongi Bey vous répond directement.',
    quick: 'Réponse rapide par téléphone et WhatsApp',
    phone: 'Téléphone',
    email: 'E-mail',
    address: 'Adresse',
    addressValue: 'Bir El Bey, Hammam Lif, Ben Arous, Tunisie',
    showMap: 'Afficher la carte',
    mapNote: 'La carte Google Maps ne se charge que si vous cliquez.',
    openMaps: 'Ouvrir dans Google Maps',
    linkedinValue: 'Voir le profil',
    facebookValue: 'Suivre la page',
  },

  request: {
    title: 'Signaler une panne ou demander une intervention',
    lead: 'Plus vous donnez de détails, plus le pré-diagnostic sera précis. Les champs marqués * sont obligatoires.',
    steps: ['Machine', 'Problème', 'Coordonnées'],
    stepOf: 'Étape {n} sur 3',
    typeLabel: 'Type de demande',
    types: {
      repair: 'Dépannage / réparation',
      maintenance: 'Maintenance préventive',
      installation: 'Installation / transfert',
      programming: 'Programmation / paramètres',
      retrofit: 'Reconditionnement',
      training: 'Formation',
      other: 'Autre demande',
    },
    machineLabel: 'Quelle machine ? *',
    brand: 'Marque',
    brandPh: 'ex. Mazak, DMG, Haas…',
    model: 'Modèle / référence',
    modelPh: 'ex. QT-200',
    controller: 'Commande numérique',
    controllerPh: 'ex. Fanuc 0i, Siemens 840D…',
    urgencyLabel: 'Urgence *',
    urgency: {
      normal: { label: 'Normale', hint: 'La machine fonctionne encore' },
      urgent: { label: 'Urgente', hint: 'Fonctionnement dégradé' },
      stopped: { label: 'Production à l’arrêt', hint: 'Traitée en priorité' },
    },
    errorCode: 'Code ou message d’alarme',
    errorCodePh: 'ex. ALM 401, SERVO ALARM…',
    description: 'Description du problème',
    descriptionPh: 'Que se passe-t-il ? Depuis quand ? Après quel événement ?',
    photos: 'Photos (machine, écran d’alarme, armoire électrique)',
    photosHint: 'Jusqu’à 5 photos. Elles sont allégées automatiquement avant l’envoi.',
    preparingPhotos: 'Préparation des photos…',
    addPhotos: 'Ajouter des photos',
    removePhoto: 'Retirer la photo',
    company: 'Société ou nom *',
    contactName: 'Personne à contacter',
    phone: 'Téléphone *',
    email: 'E-mail *',
    city: 'Ville',
    address: 'Adresse du site',
    preferredLabel: 'Comment préférez-vous être contacté ?',
    preferred: { phone: 'Appel', whatsapp: 'WhatsApp', email: 'E-mail' },
    next: 'Continuer',
    back: 'Retour',
    submit: 'Envoyer la demande',
    sending: 'Envoi en cours…',
    privacy: 'Vos informations servent uniquement à traiter votre demande.',
    errors: {
      machine: 'Choisissez un type de machine.',
      company: 'Indiquez votre société ou votre nom.',
      phone: 'Numéro de téléphone invalide.',
      email: 'Adresse e-mail invalide.',
      photoType: 'Seules les photos (JPG, PNG, WEBP, HEIC) sont acceptées.',
      photoSize: 'Cette photo est trop lourde. Essayez-en une autre (ou une capture d’écran).',
      photoCount: '5 photos maximum.',
      server: 'L’envoi a échoué. Réessayez ou appelez-nous directement.',
      rate: 'Trop de demandes envoyées. Réessayez plus tard ou appelez-nous.',
      tooLarge: 'Les photos sont trop lourdes. Retirez-en une ou deux et réessayez.',
      invalid: 'Certaines informations sont invalides. Vérifiez les champs signalés.',
      offline: 'Connexion impossible. Vérifiez votre connexion internet ou appelez-nous.',
    },
    success: {
      title: 'Demande envoyée !',
      text: 'Mongi Bey va étudier votre demande et vous recontacter. Gardez votre numéro de suivi : il vous permet de suivre l’avancement.',
      code: 'Votre numéro de suivi',
      copy: 'Copier',
      copied: 'Copié !',
      email: 'Une confirmation a été envoyée à votre adresse e-mail.',
      track: 'Suivre ma demande',
      again: 'Nouvelle demande',
    },
    aside: {
      title: 'Urgent ?',
      text: 'Pour une machine à l’arrêt, appelez directement ou envoyez des photos sur WhatsApp.',
      tipsTitle: 'Pour un diagnostic plus rapide',
      tips: ['Photographiez l’écran d’alarme', 'Notez la marque et le modèle', 'Décrivez ce qui s’est passé juste avant la panne'],
    },
  },

  track: {
    title: 'Suivre ma demande',
    lead: 'Entrez votre numéro de suivi et l’e-mail ou le téléphone utilisé lors de la demande.',
    code: 'Numéro de suivi',
    contact: 'E-mail ou téléphone',
    submit: 'Voir l’avancement',
    searching: 'Recherche…',
    notFound: 'Aucune demande trouvée avec ces informations. Vérifiez le numéro et l’e-mail ou le téléphone.',
    error: 'Le service est momentanément indisponible. Réessayez dans un instant.',
    statusLabel: 'Statut actuel',
    created: 'Demande reçue le',
    scheduled: 'Intervention prévue le',
    history: 'Historique',
    machine: 'Machine',
    statuses: {
      new: 'Reçue',
      scheduled: 'Intervention planifiée',
      in_progress: 'En cours',
      waiting_parts: 'En attente de pièces',
      done: 'Terminée',
      cancelled: 'Annulée',
    },
  },

  footer: {
    tagline: 'Réparation, maintenance et programmation de machines CNC et industrielles en Tunisie.',
    zone: 'Intervention sur site dans toute la Tunisie : Tunis, Ariana, Ben Arous, Manouba, Nabeul, Zaghouan, Bizerte, Béja, Sousse, Monastir, Mahdia, Sfax, Kairouan, Gabès…',
    navTitle: 'Navigation',
    servicesTitle: 'Services',
    contactTitle: 'Contact',
    rights: 'Tous droits réservés.',
  },

  notFound: {
    title: 'Page introuvable',
    text: 'Cette page n’existe pas ou a été déplacée. Même les meilleures machines ont parfois des alarmes.',
  },

  seo: {
    home: {
      title: 'Réparation & maintenance de machines CNC en Tunisie | CNC Service',
      description: 'Dépannage, réparation et maintenance de machines CNC et industrielles partout en Tunisie : tours, fraiseuses, centres d’usinage. Mongi Bey, plus de 15 ans d’expérience, intervention sur site.',
    },
    services: {
      title: 'Dépannage, maintenance et programmation CNC en Tunisie | CNC Service',
      description: 'Dépannage électrique et logiciel, maintenance préventive, installation, transfert, programmation d’usinage, réglage des paramètres, reconditionnement et formation.',
    },
    about: {
      title: 'Mongi Bey, expert en réparation de machines CNC et industrielles | CNC Service',
      description: 'Plus de 15 ans d’expérience en maintenance CNC. Un interlocuteur unique, du diagnostic à la remise en production, basé à Bir El Bey (Ben Arous).',
    },
    contact: {
      title: 'Contact — réparation de machines CNC et industrielles en Tunisie | CNC Service',
      description: 'Contactez Mongi Bey pour la réparation ou la maintenance de vos machines CNC et industrielles : téléphone, WhatsApp, e-mail, Bir El Bey (Ben Arous), Tunisie.',
    },
    request: {
      title: 'Signaler une panne de machine CNC ou industrielle | CNC Service',
      description: 'Décrivez la panne de votre machine CNC ou industrielle en 2 minutes, ajoutez des photos et recevez un numéro de suivi.',
    },
    track: {
      title: 'Suivre ma demande d’intervention | CNC Service',
      description: 'Suivez l’avancement de votre demande de réparation avec votre numéro de suivi.',
    },
    notFound: {
      title: 'Page introuvable | CNC Service',
      description: 'Cette page n’existe pas.',
    },
  },
};

type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends readonly (infer U)[]
      ? Widen<U>[]
      : T extends object
        ? { [K in keyof T]: Widen<T[K]> }
        : T;

export type Dict = Widen<typeof fr>;
