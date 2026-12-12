// The "Faculty" map mode: which faculty a building's offices belong to, from the offices the Facilities page lists inside it
// (building_info.json `inside`). Pure (no DOM).

/** A faculty and how its offices are named: the faculty, its school and its departments. The department to faculty pairs are
 *  those data/courses.json gives for the departments' courses. */
const OFFICES: [name: string, RegExp][] = [
  ["Arts", /Faculty of Arts|Department of (Art and Art History|Psychology|Communication|Economics|English|Classics|History|Philosophy|Political Science|Sociology|Geography|Anthropology)|School of (Creative and Performing Arts|Languages)/],
  ["Science", /Faculty of Science|Department of (Biological Sciences|Chemistry|Computer Science|Geoscience|Mathematics|Physics)/],
  ["Engineering", /Schulich School|Department of .*Engineering/],
  ["Education", /Werklund School/],
  ["Business", /Haskayne School/],
  ["Law", /Faculty of Law/],
  ["Kinesiology", /Faculty of Kinesiology/],
  ["Social Work", /Faculty of Social Work/],
  ["Veterinary Medicine", /Faculty of Veterinary Medicine/],
  ["Nursing", /Faculty of Nursing/],
  ["Medicine", /Cumming School|Department of Community Health Sciences/],
  ["Architecture", /School of Architecture/],
];

/** The faculties with an office among `inside`, in the order above. */
export const facultiesOf = (inside: string[] = []) => OFFICES.filter(([, re]) => inside.some((i) => re.test(i))).map(([name]) => name);
