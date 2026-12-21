"""Which units teach which subjects, written by hand from the subjects of data/sections and the calendar's departments. Used by
instructor_match.py to tell two people of one name apart: a page fits a person only when its unit is on a line with a subject
they teach. A subject taught by people from everywhere (UNIV, TDST, WELL, SUST, ARTS, ASHA, PLUR, LEAD) is on no line, so it
fits nobody by itself."""
import re

SCIENCE = "ACSC ASPH ASTR ASHA BCEM BIOL CHEM CMMB CPSC DATA ECOL ENSC ERTH ESCI GEOG GLGY ISEC MATH NANS PHYS PLBI QUAC SCIE SENG STAT ZOOL"
ENGINEERING = "ENAE ENCH ENCI ENCM ENDG ENEE ENEL ENEN ENER ENGG ENGO ENME ENMF ENMG ENPE ENPH ENRE ENSF PHEN SUSE BMEN"
BUSINESS = "ACCT BIMA BSEN BTMA ENTI FNCE INTB MGST MKTG OBHR OPMA QFIN REAL RMIN SCMA SGMA TOUR"
LANGUAGES = "ALMC CHIN EAST FREN GERM ITAL JPNS LANG LING RUSS SPAN INDL"
PERFORMING = "DNCE DRAM MUSI MUED MUPF"
SOCIAL = "AFST ANTH ARHI ARKY ART CMCL CNST COMS DEST ECON ENGL FILM GEOG GREK GRST GSXS HTST INDG INTR LAST LATI LWSO MHST PHIL POLI PSYC RELS SOCI STST UBST"
EDUCATION = "EDER EDPS EDPY EDUC"

TEACH = [
    (r"Faculty of Science$|Faculty of Science, (Office of the Dean|Natural Sciences)", SCIENCE),
    (r"Biological Sciences", "BIOL CMMB BCEM ECOL PLBI ZOOL ENSC SCIE NANS"),
    (r"Department of Chemistry", "CHEM BCEM ENSC SCIE NANS"),
    (r"Physics and Astronomy", "PHYS ASPH ASTR SCIE ENPH PHEN NANS QUAC"),
    (r"Computer Science|Computational Media Design", "CPSC ISEC SENG DATA CMDA SCIE QUAC ENSF"),
    (r"Mathematics and Statistics", "MATH STAT ACSC DATA SCIE QUAC"),
    (r"Earth, Energy|Geoscience", "ERTH ESCI GLGY GEOG ENSC SCIE"),
    (r"Environmental Science Program", "ENSC"),
    (r"^Schulich School of Engineering(, University of Calgary)?$|Sustainable Systems", ENGINEERING),
    (r"Electrical and (Software|Computer)", "ENEL ENSF ENCM ENGG ENDG ENEE SENG ENER SUSE PHEN BMEN"),
    (r"Mechanical and Manufacturing", "ENME ENMF ENAE ENGG ENDG ENER SUSE BMEN ENEE"),
    (r"Chemical and Petroleum", "ENCH ENPE ENEN ENGG ENDG ENER ENRE ENEE ENMG SUSE BMEN"),
    (r"Civil Engineering", "ENCI ENEN ENGG ENDG SUSE ENER ENEE"),
    (r"Geomatics", "ENGO ENGG ENDG SUSE"),
    (r"Biomedical Engineering", "BMEN ENGG ENDG ENEL ENME ENCH ENCI"),
    (r"Haskayne|Operations and Supply Chain", BUSINESS),
    (r"^Faculty of Arts$|Faculty of Arts, Dean's Office", f"{SOCIAL} {LANGUAGES} {PERFORMING}"),
    (r"Department of Philosophy|Classics and Religion", "PHIL RELS GRST GREK LATI GSXS"),
    (r"Psychology Clinic|Department of Psychology", "PSYC NEUR"),
    (r"Languages, Linguistics", f"{LANGUAGES} FILM CMCL LAST"),
    (r"Department of History", "HTST STST LAST AFST CNST MHST EAST INTR GRST GREK LATI RELS"),
    (r"Department of Geography", "GEOG UBST ENSC DEST"),
    (r"Department of Economics", "ECON"),
    (r"Department of Political Science", "POLI INTR STST LWSO DEST INDG"),
    (r"Department of Sociology", "SOCI LWSO CNST GSXS DEST"),
    (r"Creative and Performing Arts", PERFORMING),
    (r"Anthropology and Archaeology", "ANTH ARKY DEST LAST INDG"),
    (r"Department of English", "ENGL FILM GSXS"),
    (r"Communication, Media and Film", "COMS FILM CMCL"),
    (r"Art and Art History", "ART ARHI MHST"),
    (r"Military, Security", "STST POLI HTST INTR"),
    (r"Indigenous Studies", "INDG INTR INDL"),
    (r"Faculty of Law|Resources Law", "LAW LWFT LWSO"),
    (r"Kinesiology", "KNES"),
    (r"Werklund", EDUCATION),
    (r"Social Work", "SOWK"),
    (r"Nursing", "NRSG"),
    (r"Architecture, Planning", "ARCH LAND PLAN UBST"),
    (r"Public Policy", "PPOL ECON POLI"),
    (r"Cumming|Community Health Sciences|Hotchkiss|Snyder|O'Brien Institute|Libin|McCaig|Charbonneau|Mathison", "MDSC MDCH CORE NEUR CMMB BMEN"),
]


def fits(unit, subjects):
    """Whether a unit teaches any of the subjects."""
    return any(set(subjects) & set(taught.split()) for name, taught in TEACH if re.search(name, unit))
