/**
 * people.js — the mentor and mentee boxes.
 *
 *   name   as it should appear
 *   role   one line under the name
 *   photo  path to a square-ish picture. Upload a file with exactly this name into
 *          images/people/ and it appears; until then the initials are shown.
 *   link   their LinkedIn, Google Scholar or homepage URL: paste it between quotes
 *          in place of null and the name becomes a link to it.
 */
const people = {
  mentors: [
    { name: "Prof. Ram Sarkar",          role: "Professor, Jadavpur University", photo: "images/people/ram-sarkar.jpg", link: null },
    { name: "Prof. Tulika Saha",         role: "IIIT Bangalore & University of Liverpool", photo: "images/people/tulika-saha.jpg", link: null },
    { name: "Prof. Ujjwal Bhattacharya", role: "Indian Statistical Institute, Kolkata", photo: "images/people/ujjwal-bhattacharya.jpg", link: null },
    { name: "Dr. Swarnendu Ghosh",       role: "Marie Curie Postdoctoral Fellow, University of Ljubljana", photo: "images/people/swarnendu-ghosh.jpg", link: null },
    { name: "Dr. Pawan Kumar Singh",     role: "Jadavpur University", photo: "images/people/pawan-kumar-singh.jpg", link: null }
  ],
  mentees: [
    { name: "Ritwika Roy",     role: "Co-author on DRASU-Net and FSTS-Net", photo: "images/people/ritwika-roy.jpg", link: null },
    { name: "Debjyoti Mandal", role: "Co-author on “Who Remembers What?”", photo: "images/people/debjyoti-mandal.jpg", link: null }
  ]
};
