const Contact = () => {
  return (
    <div className="wrap page prose">
      <div>
        <span className="kicker">Cineclipse</span>
        <h1>Contacto</h1>

        <p>
          Si tienes preguntas, sugerencias o algún problema con CineClipse, no dudes en contactarnos.
          ¡Estamos aquí para ayudarte!
        </p>

        <div className="contacts">
          <p>
            <strong>Correo electrónico</strong>{' '}
            <a className="inline-link" href="mailto:soporte@cineclipse.com">
              soporte@cineclipse.com
            </a>
          </p>
          <p>
            <strong>Dirección</strong> Calle 123, Ciudad Película, España
          </p>
          <p>
            <strong>Horario de atención</strong> Lunes a Sábado, de 9:00 a 18:00
          </p>
        </div>
      </div>
    </div>
  );
};

export default Contact;
