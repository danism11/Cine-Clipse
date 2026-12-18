export default function Steps({ step }) {
  return (
    <ol className="steps" aria-label="Proceso de compra">
      {['Asientos', 'Pago', 'Entradas'].map((name, i) => (
        <li key={name} aria-current={step === i + 1 ? 'step' : undefined}>
          <span>{i + 1}</span>
          {name}
        </li>
      ))}
    </ol>
  );
}
