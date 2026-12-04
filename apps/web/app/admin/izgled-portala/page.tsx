import { redirect } from 'next/navigation';

/** Izgled portala je premješten u Postavke (tab „Izgled portala“); stari link ostaje radi oznaka i dnevnika. */
export default function IzgledPortalaRedirect() {
  redirect('/admin/postavke?tab=portal');
}
