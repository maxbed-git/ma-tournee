// Valeur des lettres-clés en centimes : [métropole, DROM et Mayotte]
const KEYS={AMI:[335,351],TMI:[315,330],DI:[1000,1000],PAI:[1000,1050]};
// Ligne : [libellé, lettre(s)-clé, coefficient | [prix métropole, prix DROM] en centimes | null, conditions, synonymes, options]
// Options : ap = accord préalable, neuf = nouveauté du 1er janvier 2027
const IMMU="Patient immunodéprimé ou cancéreux.",PERF="Sur prescription écrite, datée et signée, ou protocole médical écrit. À taux plein en plus d'un forfait BSA, BSB ou BSC, en AMX.";
const PLC="Peut être facturé à taux plein en plus d'un forfait BSA, BSB ou BSC, en AMX.";
const DEP50="En plus d'un forfait BSA, BSB ou BSC : en AMX, à 50 % du coefficient.";
const IPA="Majorations MIE, MCI et MAU non associables.";
const NGAP=[
{c:"Prélèvements",s:[
["Prélèvements sanguins","Titre XVI, ch. I, art. 1",[
["Prélèvement par ponction veineuse directe","AMI ou AMX",1.5,"Cumulable à taux plein quel que soit l'acte associé, y compris avec un forfait BSA, BSB ou BSC. MAU possible si l'acte est unique et coté en AMI.","prise de sang bilan sanguin ps veine"],
["Saignée","AMI",5,"","phlébotomie hémochromatose"]]],
["Autres prélèvements","Titre XVI, ch. I, art. 1",[
["Prélèvement aseptique cutané, de sécrétions muqueuses, de selles ou d'urine pour examens","AMI",1,"","ecbu écouvillon coproculture naso-pharyngé"]]],
["Prélèvement sur voie centrale","Titre XVI, ch. II, art. 2",[
["Prélèvement sanguin sur cathéter central extériorisé ou chambre implantable","AMI",1,"Protocole thérapeutique, dossier de soins et transmission au prescripteur.","prise de sang pac picc line port-a-cath"]]]]},
{c:"Injections et vaccinations",s:[
["Injections courantes","Titre XVI, ch. I, art. 1",[
["Injection intramusculaire","AMI ou AMX",1,DEP50,"im piqûre"],
["Injection sous-cutanée","AMI ou AMX",1,DEP50,"sc piqûre anticoagulant hbpm lovenox"],
["Injection intradermique","AMI ou AMX",1,DEP50,"id piqûre"],
["Injection intraveineuse directe isolée","AMI",2,"","iv ivd"],
["Injection intraveineuse directe en série","AMI",1.5,"","iv ivd"],
["Injection intraveineuse directe chez un enfant de moins de 5 ans","AMI",2,"La majoration MIE concerne les patients de moins de 7 ans.","iv pédiatrie"],
["Injection d'un implant sous-cutané","AMI",2.5,"","implant hormonal"],
["Injection en goutte à goutte par voie rectale","AMI",2,"",""],
["Injection d'un sérum selon la méthode de Besredka, surveillance incluse","AMI",5,"",""],
["Injection d'allergènes (hyposensibilisation), surveillance et tenue du dossier incluses","AMI",3,"","désensibilisation allergie"]]],
["Vaccinations","Titre XVI, ch. I, art. 1",[
["Vaccination avec prescription, ou vaccin ne nécessitant pas de prescription","AMI ou AMX",2.4,"Vaccination à domicile : dérogation à l'article 11 B.","vaccin grippe covid"],
["Vaccination sans prescription médicale préalable","AMI ou AMX",3.05,"Vaccination prescrite et réalisée par l'infirmier. À domicile : dérogation à l'article 11 B.","vaccin prescription infirmière"]]],
["Injections sur cathéter","Titre XVI, ch. II, art. 2",[
["Injection d'analgésique(s) par cathéter intrathécal ou péridural, sauf la première","AMI",5,"","péridurale morphine douleur",{ap:1}],
["Injection intraveineuse par site implanté","AMI",4,"Héparinisation et pansement inclus.","pac chambre implantable iv"],
["Injection intraveineuse par cathéter central","AMI",3,"Héparinisation et pansement inclus.","picc line voie centrale iv"]]]]},
{c:"Pansements et plaies",s:[
["Bilans de plaie","Titre XVI, ch. I, art. 2 (bilan annuel) et art. 3 (bilan complexe)",[
["Bilan à la première prise en charge d'une plaie nécessitant un pansement lourd et complexe","AMI ou AMX",11,"Plaie de plus d'un an : une séance par an au maximum. Plaie plus courte : nouveau bilan possible en cas de récidive, après au moins 2 mois d'interruption des soins. Pansement inclus. La prescription du pansement suffit. Possible même si un bilan annuel a déjà été fait. Compte rendu au DMP. Non associable à la MCI.","bilan plaie complexe"],
["Bilan infirmier annuel d'une plaie à risque de complication ou de récidive","AMI",3.48,"À l'occasion d'un pansement courant, en accès direct ou sur prescription. Aucune prescription nécessaire pour le bilan. Une fois par patient sur 12 mois consécutifs. Pansement inclus. Compte rendu au DMP. Pas de cumul avec un forfait journalier, ni si un bilan de plaie complexe a été fait sur la même période.","bilan plaie annuel",{neuf:1}]]],
["Pansements courants","Titre XVI, ch. I, art. 2",[
["Pansement de plaie non chirurgicale (ulcère, escarre, plaie aiguë ou chronique)","AMI",2.02,"Avec ou sans prescription médicale. Non facturable si le pansement est la conséquence d'un acte réalisé par l'infirmier. Non cumulable avec un forfait de dépendance.","pansement simple autre pansement accès direct"],
["Pansement de plaie chirurgicale simple","AMI",2.02,"Sur prescription médicale.","pansement simple autre pansement postopératoire"],
["Pansement de stomie","AMI",3,"","colostomie iléostomie poche"],
["Pansement de trachéotomie","AMI",3,"Aspiration et changement éventuel de canule ou de sonde inclus.","trachéo canule"],
["Pansement de plaies opératoires étendues ou multiples","AMI",3,"Après abdominoplastie ou chirurgie mammaire, par exemple. Chirurgie mammaire bilatérale : deux actes possibles, le second à 50 %.","sein mastectomie"],
["Pansement postopératoire d'exérèse de varices ou de ligature de veines perforantes","AMI",3,"Deux actes au maximum, quelle que soit la localisation des plaies.","stripping"]]],
["Ablation de fils ou d'agrafes","Titre XVI, ch. I, art. 2",[
["Ablation de fils ou d'agrafes, 10 ou moins","AMI",2,"Pansement éventuel inclus.","retrait points suture"],
["Ablation de fils ou d'agrafes, plus de 10","AMI",4,"Pansement éventuel inclus.","retrait points suture"]]],
["Pansements lourds et complexes","Titre XVI, ch. I, art. 3",[
["Pansement de brûlure étendue ou de plaie chimique ou thermique étendue","AMI ou AMX",4,"Surface supérieure à 5 % de la surface corporelle. "+PLC,"brûlé"],
["Pansement de brûlure après radiothérapie","AMI ou AMX",4,"Surface supérieure à 2 % de la surface corporelle. "+PLC,"radiodermite"],
["Pansement d'ulcère étendu ou de greffe cutanée","AMI ou AMX",4,"Surface supérieure à 60 cm². "+PLC,""],
["Pansement d'ulcère ou de greffe cutanée avec pose de compression","AMI ou AMX",5.1,PLC,"bande contention veineux"],
["Pansement d'amputation nécessitant détersion, épluchage et régularisation","AMI ou AMX",4,PLC,"moignon"],
["Pansement de fistule digestive","AMI ou AMX",4,PLC,""],
["Pansement de pertes de substance traumatiques ou néoplasiques avec lésions profondes","AMI ou AMX",4,PLC,"tumeur"],
["Pansement nécessitant un méchage ou une irrigation","AMI ou AMX",4,PLC,"mèche abcès sinus pilonidal"],
["Pansement d'escarre profonde et étendue atteignant les muscles ou les tendons","AMI ou AMX",4,PLC,"escarre stade 4"],
["Pansement chirurgical avec matériel d'ostéosynthèse extériorisé","AMI ou AMX",4,PLC,"fixateur externe broche"],
["Analgésie topique préalable à un pansement d'ulcère ou d'escarre","AMI ou AMX",1.1,"8 par épisode de cicatrisation, renouvelable une fois au maximum. Cumulable à taux plein avec le pansement de la même séance.","emla lidocaïne anesthésie"]]],
["Pression négative","Titre XVI, ch. I, art. 3",[
["Pose d'un système de traitement par pression négative, console et pansement","AMI ou AMX",4.6,"Système à usage unique. Prescription hospitalière initiale de 30 jours, renouvelable une fois. Suivi hebdomadaire par le prescripteur. Plaies chroniques en seconde intention, selon la HAS. Nouveau système si le précédent est saturé ou après 7 jours.","tpn vac pico"],
["Mise en place d'un pansement additionnel de pression négative, sans changement de console","AMI ou AMX",2.1,"Mêmes conditions de prescription que la pose du système.","tpn vac pico"]]],
["Patient insulino-traité","Titre XVI, ch. II, art. 5 bis",[
["Pansement lourd et complexe avec détersion et défibrination chez un patient insulino-traité","AMI ou AMX",4,"Cumulable avec les autres actes de l'article 5 bis. "+PLC,"diabète pied diabétique mal perforant"],
["Analgésie topique préalable à un pansement chez un patient insulino-traité","AMI ou AMX",1.1,"8 par épisode de cicatrisation, renouvelable une fois au maximum. Cumulable à taux plein avec les autres actes de l'article 5 bis.","emla diabète"]]],
["Télésoin","Titre XVI, ch. I, art. 14",[
["Surveillance à distance d'un pansement par vidéotransmission","TMI",1.6,"4 par mois et par patient au maximum, après un pansement réalisé en présence du patient. Non facturable le même jour qu'un pansement.","télésoin visio"]]]]},
{c:"Perfusions et cathéters",s:[
["Perfusions","Titre XVI, ch. II, art. 3",[
["Perfusion courte, 1 heure ou moins, sous surveillance continue","AMI ou AMX",9,PERF+" Cumulable à taux plein avec le forfait de plus d'une heure.","perf antibiotique"],
["Supplément par heure de surveillance continue après la première heure","AMI ou AMX",6,"5 heures au maximum. "+PERF,"perf"],
["Perfusion de plus d'une heure avec organisation de la surveillance","AMI ou AMX",14,PERF+" Cumulable à taux plein avec le forfait de perfusion courte.","perf longue hydratation"],
["Organisation de la surveillance de la perfusion, par jour","AMI ou AMX",4,"Hors jour de pose et de retrait. Ni frais de déplacement ni majoration de nuit ou de dimanche pour cet acte. "+PERF,"perf"],
["Changement de flacon, branchement en Y, débranchement, déplacement ou contrôle du débit","AMI ou AMX",4.1,"Sans surveillance continue, en dehors de la pose. "+PERF,"perf poche"],
["Arrêt et retrait du dispositif de perfusion","AMI ou AMX",5,"Pansement inclus. Non cumulable avec un forfait de perfusion sous surveillance continue. "+PERF,"perf déperfusion débranchement"]]],
["Perfusion et mucoviscidose","Titre XVI, ch. II, art. 5",[
["Perfusion intraveineuse d'antibiotiques sous surveillance continue, mucoviscidose","AMI ou AMX",15,"Cotation globale, gestes et surveillance inclus. Protocole et feuille de surveillance au domicile. Sans surveillance continue : forfait de plus d'une heure.","perf"]]],
["Entretien des cathéters","Titre XVI, ch. II, art. 1",[
["Entretien d'un cathéter péritonéal","AMI",4,"",""],
["Entretien d'un cathéter extériorisé, d'un site implantable ou d'un cathéter central posé par voie périphérique","AMI",4,"","picc line pac rinçage héparinisation pansement voie centrale chambre implantable"]]]]},
{c:"Immunodéprimé ou cancéreux",s:[
["Injections et aérosols","Titre XVI, ch. II, art. 4",[
["Séance d'aérosols à visée prophylactique","AMI",5,IMMU,"pentamidine"],
["Injection intramusculaire ou sous-cutanée, patient immunodéprimé ou cancéreux","AMI ou AMX",1.5,IMMU+" "+DEP50,"im sc cancer"],
["Injection intraveineuse, patient immunodéprimé ou cancéreux","AMI",2.5,IMMU,"iv cancer"],
["Injection intraveineuse d'un produit de chimiothérapie anticancéreuse","AMI",7,IMMU,"chimio iv cancer"]]],
["Perfusions","Titre XVI, ch. II, art. 4",[
["Perfusion courte, 1 heure ou moins, sous surveillance continue, patient immunodéprimé ou cancéreux","AMI ou AMX",10,PERF+" Cumulable à taux plein avec le forfait de plus d'une heure.","perf chimio cancer"],
["Supplément par heure de surveillance continue, patient immunodéprimé ou cancéreux","AMI ou AMX",6,"Après la première heure, 5 heures au maximum. "+PERF,"perf chimio cancer"],
["Perfusion de plus d'une heure avec organisation de la surveillance, patient immunodéprimé ou cancéreux","AMI ou AMX",15,PERF+" Cumulable à taux plein avec le forfait de perfusion courte.","perf chimio cancer"],
["Organisation de la surveillance de la perfusion, par jour, patient immunodéprimé ou cancéreux","AMI ou AMX",4,"Hors jour de pose et de retrait. Ni frais de déplacement ni majoration de nuit ou de dimanche pour cet acte. "+PERF,"perf chimio cancer"],
["Changement de flacon, branchement en Y, débranchement ou contrôle du débit, patient immunodéprimé ou cancéreux","AMI ou AMX",4.1,"Sans surveillance continue, en dehors de la pose. "+PERF,"perf chimio cancer"],
["Arrêt et retrait du dispositif de perfusion, patient immunodéprimé ou cancéreux","AMI ou AMX",5,"Pansement inclus. Non cumulable avec un forfait de perfusion sous surveillance continue. "+PERF,"perf chimio cancer débranchement"]]]]},
{c:"Diabète",s:[
["Patient insulino-traité","Titre XVI, ch. II, art. 5 bis",[
["Surveillance et observation d'un patient insulino-traité, par séance","AMI ou AMX",1,"Adaptation des doses et fiche de surveillance. Cumulable à taux plein avec les actes de l'article 5 bis. "+DEP50,"glycémie capillaire dextro hgt"],
["Injection sous-cutanée d'insuline","AMI ou AMX",1,"Cumulable à taux plein avec les actes de l'article 5 bis. "+DEP50,"diabète piqûre"],
["Séance hebdomadaire de surveillance et de prévention, patient insulino-traité de plus de 75 ans","AMI",4,"Une demi-heure. Non cumulable avec une prise en charge de patient dépendant.","diabète âgé"]]],
["Consultation","Titre XVI, ch. III, art. 1",[
["Consultation pour patient nouvellement insulino-traité","CIA",[2000,2100],"Diabète de type 2 en ALD, dans les 6 mois suivant le début de l'insuline. 4 par patient au maximum. Séance dédiée, compte rendu au DMP. Seuls les frais de déplacement sont associables. Non facturable pour un patient en forfait de soins infirmiers.","diabète insuline"]]],
["Enfant scolarisé","Titre XVI, ch. II, art. 5 bis ; MSD : dispositions générales, art. 23.7",[
["Lecture et analyse de la glycémie d'un enfant diabétique à l'école","AMI",1,"Moins de 16 ans, temps scolaire ou périscolaire, dans l'établissement ou le centre d'activités. Cumulable à taux plein avec le bolus. Frais de déplacement, MIE et MSD une seule fois par déplacement.","dextro capteur scolaire pédiatrie",{neuf:1}],
["Administration d'un bolus d'insuline par pompe à un enfant diabétique à l'école","AMI",1,"Moins de 16 ans, temps scolaire ou périscolaire, dans l'établissement ou le centre d'activités. Cumulable à taux plein avec la lecture de la glycémie. Frais de déplacement, MIE et MSD une seule fois par déplacement.","scolaire pédiatrie",{neuf:1}],
["Majoration scolaire diabète","MSD",[700,700],"Diabète de type 1 en ALD, moins de 16 ans. Une seule fois par déplacement.","enfant école",{neuf:1}]]]]},
{c:"Urinaire et gynécologie",s:[
["Sondage urinaire","Titre XVI, ch. I, art. 6",[
["Cathétérisme urétral chez la femme","AMI",3,"","sondage évacuateur sonde"],
["Cathétérisme urétral chez l'homme","AMI",4,"","sondage évacuateur sonde"],
["Changement de sonde urinaire à demeure chez la femme","AMI",3,"","sad sondage pose"],
["Changement de sonde urinaire à demeure chez l'homme","AMI",4,"","sad sondage pose"],
["Retrait de sonde urinaire","AMI",2,"","ablation sad désondage"],
["Éducation à l'autosondage","AMI",3.5,"10 séances au maximum, sondage éventuel inclus. Non cumulable avec le cathétérisme ou le changement de sonde.","éducation thérapeutique"],
["Réadaptation de vessie neurologique","AMI",4.5,"Sondage éventuel inclus. Non cumulable avec le cathétérisme ou le changement de sonde.","rééducation vésicale"]]],
["Autres soins","Titre XVI, ch. I, art. 6",[
["Instillation ou lavage vésical","AMI",1.25,"Sonde en place.","irrigation vessie"],
["Pose isolée d'un étui pénien","AMI",1,"Une fois par 24 heures.","penilex"],
["Injection vaginale","AMI",1.25,"",""],
["Soins gynécologiques au décours immédiat d'une curiethérapie","AMI",1.5,"","cancer"]]]]},
{c:"Digestif, respiratoire et peau",s:[
["Sondes et alimentation","Titre XVI, ch. I, art. 4",[
["Pose de sonde gastrique","AMI",3,"","sng naso-gastrique"],
["Alimentation entérale par gavage, en déclive ou par nutri-pompe, par séance","AMI",3,"","gastrostomie gpe nutrition"],
["Alimentation entérale par voie jéjunale avec sondage de la stomie, par séance","AMI",4,"","jéjunostomie nutrition"]]],
["Appareil digestif","Titre XVI, ch. I, art. 7 et ch. II, art. 6",[
["Soins de bouche avec application de produits médicamenteux après radiothérapie","AMI",1.25,"","mucite"],
["Lavement évacuateur ou médicamenteux","AMI",3,"","constipation normacol"],
["Extraction de fécalome ou extraction manuelle des selles","AMI",3,"","constipation"],
["Irrigation colique dans les suites immédiates d'une stomie définitive","AMI",4,"20 séances au maximum.","colostomie"]]],
["Dialyse péritonéale","Titre XVI, ch. II, art. 6",[
["Dialyse péritonéale, par séance","AMI",4,"4 séances par jour au maximum.","dpca rein"],
["Dialyse péritonéale par cycleur, branchement ou débranchement","AMI",4,"Par séance.","dpa rein"],
["Dialyse péritonéale par cycleur, organisation de la surveillance","AMI",4,"Par période de 12 heures.","dpa rein"]]],
["Appareil respiratoire","Titre XVI, ch. I, art. 5",[
["Séance d'aérosol","AMI",1.5,"","nébulisation"],
["Lavage d'un sinus","AMI",2,"",""]]],
["Enveloppe cutanée","Titre XVI, ch. I, art. 8",[
["Pulvérisation de produit médicamenteux","AMI",1.25,"",""],
["Test tuberculinique","AMI",0.5,"","idr tubertest"],
["Lecture d'un timbre tuberculinique","AMI",1,"","idr tubertest"]]]]},
{c:"Surveillance et médicaments",s:[
["Prise médicamenteuse","Titre XVI, ch. I, art. 10",[
["Administration et surveillance de la prise médicamenteuse à domicile, par passage, premier mois","AMI",1.2,"Troubles neurologiques, psychiatriques, cognitifs, sensoriels ou moteurs rendant impossible l'auto-administration. Voies orale, ophtalmique, auriculaire, nasale, cutanée, vaginale et rectale. Fiche de surveillance. Une fois par passage, avec au moins un médicament remboursable. Hors établissements de santé et d'hébergement, sauf résidences autonomie.","pilulier comprimés distribution médicaments psychiatrie"],
["Administration et surveillance de la prise médicamenteuse à domicile, par passage, au-delà du premier mois","AMI",1.2,"Mêmes conditions que le premier mois.","pilulier comprimés distribution médicaments psychiatrie",{ap:1}],
["Surveillance et observation à la mise en œuvre ou à la modification d'un traitement","AMI",1,"15 passages au maximum, avec fiche de surveillance.","tension pouls constantes"],
["Accompagnement à domicile de la prise médicamenteuse, séance initiale","AMI",5.1,"Patient non dépendant, polymédiqué, avec des critères de fragilité identifiés par le médecin. Trois séances en un mois, renouvelables une fois sur 12 mois. Retour écrit au médecin. Non cumulable avec les autres actes de l'article 10 dans la même séance.","observance"],
["Accompagnement à domicile de la prise médicamenteuse, 2e et 3e séances","AMI",4.6,"Mêmes conditions que la séance initiale.","observance"]]],
["Insuffisance cardiaque et BPCO","Titre XVI, ch. II, art. 5 ter",[
["Séance de suivi après hospitalisation pour décompensation cardiaque ou exacerbation de BPCO","AMI ou AMX",5.8,"15 séances au maximum, la première dans les 7 jours suivant la sortie, puis une visite par semaine pendant au moins 2 mois. Formation au suivi exigée. Pas de majoration de nuit ni de jour férié. À taux plein en plus d'un forfait de dépendance. Non cumulable avec la séance hebdomadaire de l'article 5 bis.","prado ic"]]]]},
{c:"Soins postopératoires",s:[
["Sur protocole du chirurgien ou de l'anesthésiste","Titre XVI, ch. II, art. 7",[
["Surveillance clinique et accompagnement postopératoire à domicile","AMI",3.9,"3 séances au maximum, du jour du retour à domicile jusqu'à J+6 inclus, ou jusqu'à la veille de la consultation chirurgicale si elle est avant. Non cumulable avec la surveillance de cathéter périnerveux.","raac ambulatoire chirurgie"],
["Surveillance ou retrait de cathéter périnerveux","AMI",4.2,"3 jours consécutifs au maximum. Un acte par jour avec un aidant, deux sans aidant.","kt analgésie postopératoire"],
["Retrait de sonde urinaire postopératoire","AMI",2,"Associable à une séance postopératoire ou périnerveuse sans application de l'article 11 B.","ablation désondage"],
["Surveillance de drain de Redon ou retrait de drain postopératoire","AMI",2.8,"2 séances au maximum. Associable à une séance postopératoire ou périnerveuse sans application de l'article 11 B.","ablation"]]]]},
{c:"Dépendance et BSI",s:[
["Bilan de soins infirmiers","Titre XVI, ch. I, art. 12",[
["BSI initial","DI",2.5,"Préalable à tout forfait de dépendance. Il se clôture automatiquement après 5 jours sans réponse du prescripteur.","bilan de soins infirmiers dsi"],
["BSI de renouvellement","DI",1.2,"À l'échéance de 12 mois.","bilan de soins infirmiers"],
["BSI intermédiaire","DI",1.2,"En cas d'évolution clinique importante, 2 au maximum sur 12 mois. Pas de nouvelle prescription si la dernière a moins d'un an.","bilan de soins infirmiers"]]],
["Forfaits journaliers","Dispositions générales, art. 23.3",[
["Forfait journalier, charge en soins légère","BSA",[1300,1325],"Couvre les actes de la journée. Une fois par jour, après un BSI. Voir les cumuls dans l'onglet Règles.","dépendance toilette nursing ais"],
["Forfait journalier, charge en soins intermédiaire","BSB",[1820,1855],"Couvre les actes de la journée. Une fois par jour, après un BSI. Voir les cumuls dans l'onglet Règles.","dépendance toilette nursing ais"],
["Forfait journalier, charge en soins lourde","BSC",[2870,2925],"Couvre les actes de la journée. Une fois par jour, après un BSI. Voir les cumuls dans l'onglet Règles.","dépendance toilette nursing ais grabataire"]]]]},
{c:"Majorations",s:[
["Nuit, dimanche et jours fériés","Dispositions générales, art. 14",[
["Majoration de nuit, de 20 h à 23 h et de 5 h à 8 h","Nuit",[915,915],"Urgence justifiée par l'état du patient, ou nécessité de nuit inscrite sur l'ordonnance.","soir"],
["Majoration de nuit, de 23 h à 5 h","Nuit",[1830,1830],"Urgence justifiée par l'état du patient, ou nécessité de nuit inscrite sur l'ordonnance.",""],
["Majoration de dimanche et de jour férié","Dimanche",[850,850],"À partir du samedi 8 h pour les appels d'urgence. Pour des soins répétés, l'ordonnance doit prévoir une exécution quotidienne.","week-end samedi"]]],
["Majorations liées à l'acte ou au patient","Dispositions générales, art. 23",[
["Majoration d'acte unique","MAU",[135,135],"Acte unique en AMI, de coefficient inférieur ou égal à 1,5, au cabinet ou à domicile. Cumulable avec la MIE. Non cumulable avec BSA, BSB, BSC, AMX, IFI ni MCI.",""],
["Majoration de coordination infirmière","MCI",[500,500],"À domicile, pour un pansement lourd et complexe ou pour un patient en soins palliatifs. Une seule fois par intervention. Non associable au bilan de plaie AMI 11.","palliatif"],
["Majoration enfant de moins de 7 ans","MIE",[315,315],"","pédiatrie nourrisson"]]]]},
{c:"Déplacements",s:[
["Indemnités forfaitaires","Dispositions générales, art. 13",[
["Indemnité forfaitaire de déplacement","IFD",[275,275],"Acte à domicile, hors forfait de dépendance.","trajet"],
["Indemnité forfaitaire de déplacement, forfait de dépendance ou IPA","IFI",[275,275],"4 par jour et par patient au maximum. Plusieurs patients dépendants au même passage : IFI 1 pour le premier, IFI 0,01 pour les suivants.","trajet bsi"]]],
["Indemnités kilométriques","Dispositions générales, art. 13",[
["Indemnité kilométrique en plaine, par km","IK",[35,35],"Abattement de 2 km sur l'aller-retour. Abattements journaliers à partir de 300 km.","trajet kilomètre"],
["Indemnité kilométrique en montagne, par km","IKM",[50,50],"Abattement de 1 km sur l'aller-retour. Abattements journaliers à partir de 300 km.","trajet kilomètre"],
["Indemnité kilométrique à pied ou à ski, par km","IKS",[340,366],"","trajet kilomètre"]]]]},
{c:"Télésanté, régulation, dépistage",s:[
["Accompagnement de téléconsultation","Dispositions générales, art. 14.9.5",[
["Accompagnement de téléconsultation pendant un soin prévu","TLS",[1000,1000],"Cumulable à taux plein avec le soin. Pas de prescription requise.","visio"],
["Accompagnement de téléconsultation dans un lieu dédié","TLL",[1200,1200],"Acte isolé. Frais de déplacement applicables une seule fois pour plusieurs patients successifs, 2 déplacements par jour au maximum.","visio"],
["Accompagnement de téléconsultation à domicile, hors soin prévu","TLD",[1500,1500],"Acte isolé. Frais de déplacement applicables.","visio"]]],
["Téléexpertise","Dispositions générales, art. 14.9.6",[
["Demande de téléexpertise","RQD",null,"4 par an, par infirmier et par patient. Montant non retrouvé dans les sources consultées.","avis médecin"]]],
["Soins non programmés","Dispositions générales, art. 23.6",[
["Majoration pour intervention à la demande de la régulation","MIR",[1500,1500],"PDSA ou SAS, à domicile. 20 par semaine et par infirmier. Retour d'information obligatoire à la régulation. Ne vaut que pour l'intervention demandée. L'acte peut être coté en AMI même le jour d'un forfait BSA, BSB ou BSC.","urgence samu 15"],
["Levée de doute sans autre acte, à la demande de la régulation","AMI",1.35,"Se cote avec la MIR. Cumulable seulement avec les frais de déplacement, les majorations de nuit, de dimanche et de jour férié, et la MIE. Non cumulable avec la MAU ni avec un autre acte.","urgence samu 15"]]],
["Dépistage","Avenant 11, art. 5.8 (absent de la NGAP)",[
["Remise du kit de dépistage du cancer colorectal","RKD",[300,315],"Complément de 2 € (2,10 € outre-mer) si le patient réalise le test, versé au 2e trimestre de l'année suivante.","test immunologique"]]]]},
{c:"Pratique avancée (IPA)",s:[
["Suivi régulier","Titre XVI, partie II, ch. I",[
["Forfait d'initiation du suivi","PAI",7,"Premier contact en présence du patient. "+IPA,"ipa"],
["Forfait de suivi","PAI",5,"2 par semestre : 3 la première année si le médecin adresse le patient, 4 en accès direct, puis 4 par an. Au moins une consultation dans le semestre. "+IPA,"ipa"],
["Forfait de suivi rapproché","PAI",2.1,"4e et 5e consultations du semestre. "+IPA,"ipa"],
["Acte traceur, séance non couverte par un forfait","PAI",0.01,"","ipa"]]],
["Prise en charge ponctuelle","Titre XVI, partie II, ch. II",[
["Bilan ponctuel IPA","PAI",3,"En présence du patient. Une fois par année civile et par patient. Compte rendu au médecin orienteur et au DMP. Non facturable le même jour qu'une consultation IPA.",""],
["Consultation IPA","PAI",2.1,"4 par année civile et par patient. Non facturable le même jour qu'un bilan. Majorations de nuit, dimanche, jour férié, MIE, MCI et MAU associables selon la NGAP.",""]]],
["Majoration","Dispositions générales, art. 23.4",[
["Majoration d'âge IPA, moins de 7 ans ou 80 ans et plus","MIP",[390,null],"Montant outre-mer non indiqué par ameli.",""]]]]}
];
// Texte : « - » = puce, **gras**, [lien](https://…)
const RULES=[
["Plusieurs actes dans la même séance",["Article 11 B des dispositions générales : l'acte au plus fort coefficient est coté à 100 %, le deuxième à 50 %, les suivants ne sont pas facturés.","Dérogations à taux plein :","- la ponction veineuse directe, quel que soit l'acte associé ;","- l'analgésie topique avec le pansement de la même séance ;","- les actes de l'article 5 bis (patient insulino-traité) entre eux ;","- le forfait de perfusion sous surveillance continue avec le forfait de plus d'une heure ;","- les accompagnements de téléconsultation et les vaccinations à domicile ;","- en postopératoire, le retrait de sonde et la surveillance de drain avec une séance de surveillance."]],
["Patient dépendant : BSI et forfaits",["Le forfait BSA, BSB ou BSC couvre les actes infirmiers de la journée et reste facturé à taux plein. Il exige un BSI préalable. Les actes facturables en plus se cotent en AMX.","- **À taux plein :** perfusion, pansement lourd et complexe, séance de suivi après hospitalisation pour insuffisance cardiaque ou BPCO, ponction veineuse directe.","- **À 50 % :** injections IM, SC et intradermiques, injection d'insuline et surveillance du patient insulino-traité.","- **Non facturable :** la MAU."]],
["Accord préalable",["Deux actes du titre XVI portent la mention : l'injection d'analgésiques par cathéter intrathécal ou péridural, et la prise médicamenteuse au-delà du premier mois. La demande part avec l'ordonnance au contrôle médical avant l'acte. Sans réponse le 15e jour après réception, l'accord est réputé acquis."]],
["Déplacements",["- **IFD :** même agglomération, ou moins de 2 km en plaine et 1 km en montagne.","- **IK :** hors agglomération et au-delà de ces distances, avec un abattement de 2 km à l'aller comme au retour (1 km en montagne). Elle se cumule avec l'IFD ou l'IFI. Codes : IK en plaine, IKM en montagne, IKS à pied ou à ski.","- **Plafond journalier des IK :** aucun abattement jusqu'à 299 km facturables, 50 % de 300 à 399 km, 100 % à partir de 400 km.","- **IFI :** remplace l'IFD pour un patient dépendant, 4 par jour et par patient au maximum. Plusieurs patients dépendants dans le même domicile : IFI 1 pour le premier, IFI 0,01 pour chacun des suivants. Les autres patients vus dans ce domicile n'ouvrent droit à aucun frais de déplacement."]],
["Nuit, dimanche et jours fériés",["La nuit va de 20 h à 8 h, si l'appel a eu lieu entre 19 h et 7 h. La majoration suppose une urgence justifiée par l'état du patient. Pour des actes répétés, la prescription doit indiquer la nécessité impérieuse d'une exécution de nuit ou rigoureusement quotidienne."]],
["Ordonnance « jusqu'à cicatrisation »",["Elle vaut trois mois de soins au maximum, sauf durée précisée par le médecin. Elle concerne les pansements courants, les pansements lourds et complexes, et ceux du patient insulino-traité."]],
["Prochaines échéances de l'avenant 11",["- **1er juillet 2027 :** consultation CIB à 20 € après Mon Bilan Prévention, sous réserve de l'avis de la HAS.","- **1er novembre 2027 :** AMI et AMX à 3,45 € (3,62 € outre-mer).","- **1er janvier 2028 :** nouveaux actes de surveillance à domicile."]]];
const SOURCES=[
["Ce qui reste à vérifier",["Les cotations et les conditions ont été relues dans la NGAP officielle en vigueur au 1er janvier 2027. Les libellés sont résumés : seul le texte officiel fait foi.","- **Montants en euros :** la NGAP ne les contient pas. Ils viennent du tableau d'ameli au 6 novembre 2026, sauf la MSD (7 €), reprise de l'avenant 11.","- **AMI et AMX outre-mer :** le tableau d'ameli affiche 3,30 €, alors que son actualité sur l'avenant 11 et la FNI donnent 3,51 €. L'application calcule avec 3,51 €.","- **TMI :** ameli affiche 3,15 € en métropole et 3,30 € outre-mer, sans la hausse de l'AMI. Valeurs reprises telles quelles.","- **RQD :** montant non trouvé.","- **RKD :** prévu par l'avenant 11 et le tableau d'ameli, absent de la NGAP.","- **SFI :** les cotations réservées aux sages-femmes ne sont pas reprises."]],
["Sources",["- [Ameli, page des nomenclatures](https://www.ameli.fr/infirmier/exercice-liberal/facturation-remuneration/nomenclatures-ngap-lpp), avec la NGAP officielle du 1er janvier 2027","- [Ameli, tarifs conventionnels](https://www.ameli.fr/infirmier/exercice-liberal/facturation-remuneration/tarifs-conventionnels/tarifs) au 6 novembre 2026","- [Ameli, mesures de l'avenant 11](https://www.ameli.fr/infirmier/actualites/avenant-11-de-nouvelles-mesures-de-valorisation-pour-les-infirmiers-compter-du-6-novembre)","- [Avenant 11, texte du Journal officiel](https://www.sniil.fr/wp-content/uploads/2026/05/IDEL-avenant11-JORF.pdf)","- [FNI, nomenclature](https://fni.fr/exercer-en-liberal/votre-nomenclature/)"]]];
// Version de la NGAP livrée avec l’application.
const BASE={id:"2027-01-01",label:"1er janvier 2027",keys:KEYS,acts:NGAP,rules:RULES,sources:SOURCES};
