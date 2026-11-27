import { useRef, useState } from "react";
import { validateOrder } from "./validateOrder.js";
import { orderTotal } from "./orderTotal.js";

export const STEPS = ["datos", "pago", "resumen"];
export const EMPTY_FORM = { name: "", email: "", phone: "", address: "", method: "card" };

// TODO (parte 5): el hook del checkout por pasos. Los pasos son "datos" -> "pago" -> "resumen" y, al crearse el
// pedido, "confirmado". Recibe { lines, catalog, createOrder }: createOrder es la función que habla con el servidor
// (se inyecta, como fetchPlans en la S11: así la prueba controla cuándo y cómo responde).
//
// Devuelve { step, form, errors, submitting, order, error, setField, next, back, submit, reset }:
//
//   step, form   el paso actual y todo lo escrito (name, email, phone, address, method). Empieza en "datos" con EMPTY_FORM.
//   setField(name, value)  actualiza un campo del formulario sin tocar los demás.
//   next()       valida SOLO los campos del paso actual con validateOrder (datos: name, email, phone, address; pago: payment).
//                Si hay errores: `errors` queda como { campo: código } (por ejemplo { email: "email" }), no avanza y
//                devuelve false. Si no: borra los errores, avanza un paso y devuelve true. Desde "resumen" no hace nada.
//   back()       vuelve un paso (no baja de "datos"), borra errores y CONSERVA todo lo escrito.
//   submit()     solo en "resumen". Llama UNA vez a createOrder({ customer, lines, payment, total }) donde lines son
//                { productId, qty, price } de las líneas del carrito y total es orderTotal(...).total (provisional).
//                Mientras espera, submitting es true. Si responde: guarda `order` y pasa a "confirmado". Si falla:
//                guarda el error en `error`, vuelve a submitting false y se queda en "resumen" para reintentar.
//                Una segunda llamada mientras hay una en vuelo NO envía otro pedido, ni siquiera si ocurre en el mismo
//                instante (antes de que React dibuje de nuevo).
//   reset()      vuelve a empezar.
//
// Importa validateOrder y orderTotal de "./validateOrder.js" y "./orderTotal.js". Pista: src/test/useCheckout.test.jsx.
export function useCheckout({ lines, catalog, createOrder }) {
  const [step, setStep] = useState("datos");
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const inFlight = useRef(false);
  const fields = step === "datos" ? ["name", "email", "phone", "address"] : step === "pago" ? ["payment"] : [];
  const stepIndex = STEPS.indexOf(step);
  function setField(name, value) { setForm((current) => ({ ...current, [name]: value })); }
  function next() {
    if (stepIndex < 0 || stepIndex >= STEPS.length) return false;
    const validation = validateOrder({ customer: form, lines: [{ productId: catalog[0]?.id, qty: 1 }], payment: { method: form.method } }, catalog)
      .filter((item) => fields.includes(item.field) || (step === "pago" && item.field === "payment"));
    setErrors(Object.fromEntries(validation.map(({ field, code }) => [field, code])));
    if (validation.length) return false;
    setStep(STEPS[stepIndex + 1]);
    return true;
  }
  function back() {
    if (stepIndex <= 0) return;
    setErrors({});
    setStep(STEPS[stepIndex - 1]);
  }
  async function submit() {
    if (step !== "resumen" || inFlight.current) return null;
    inFlight.current = true;
    setSubmitting(true); setError(null);
    const customer = { name: form.name, email: form.email, phone: form.phone, address: form.address };
    try {
      const total = orderTotal(lines, catalog).total;
      const created = await createOrder({ customer, lines, payment: { method: form.method }, total });
      setOrder(created); setStep("confirmado"); return created;
    } catch (err) { setError(err); return null; }
    finally { inFlight.current = false; setSubmitting(false); }
  }
  function reset() { setStep("datos"); setForm(EMPTY_FORM); setErrors({}); setSubmitting(false); setOrder(null); setError(null); inFlight.current = false; }
  return {
    step,
    form, errors, submitting, order, error, setField, next, back, submit, reset,
  };
}
