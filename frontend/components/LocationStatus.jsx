"use client";

// Estados de la ubicación del dispositivo, vistos por el usuario.
export const LOCATION_STATUS = Object.freeze({
  idle: "idle",
  checking: "checking",
  ready: "ready",
  prompt: "prompt",
  denied: "denied",
  timeout: "timeout",
  unavailable: "unavailable",
  unsupported: "unsupported",
});

export function detectPlatform() {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  const hint = navigator.userAgentData?.platform || navigator.platform || "";

  if (/iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(hint) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Win/i.test(hint) || /Windows/i.test(ua)) return "windows";
  if (/Mac/i.test(hint) || /Macintosh/i.test(ua)) return "mac";
  return "other";
}

const BROWSER_PERMISSION_STEPS = {
  windows: [
    "Haz clic en el icono que está a la izquierda de la dirección de la página (arriba, junto a \"mundoocupacional-actas\").",
    "Busca \"Ubicación\" y cámbialo a \"Permitir\".",
    "Recarga la página (tecla F5). Tu borrador queda guardado si pulsaste \"Guardar borrador\".",
  ],
  mac: [
    "Haz clic en el icono que está a la izquierda de la dirección de la página.",
    "Busca \"Ubicación\" y cámbialo a \"Permitir\".",
    "Recarga la página (Cmd + R). Tu borrador queda guardado si pulsaste \"Guardar borrador\".",
  ],
  android: [
    "Toca el icono que está a la izquierda de la dirección de la página.",
    "Entra a \"Permisos\" y activa \"Ubicación\".",
    "Recarga la página.",
  ],
  ios: [
    "Abre la app Ajustes > Privacidad y seguridad > Localización y verifica que esté activada.",
    "En esa misma lista entra a \"Sitios web de Safari\" (o a Chrome si usas Chrome) y elige \"Mientras se usa la app\".",
    "Vuelve aquí y recarga la página.",
  ],
  other: [
    "Haz clic en el icono que está a la izquierda de la dirección de la página.",
    "Busca \"Ubicación\" y cámbialo a \"Permitir\".",
    "Recarga la página.",
  ],
};

// El navegador ya tiene permiso, pero el equipo no entrega la ubicación.
const DEVICE_LOCATION_STEPS = {
  windows: [
    "Abre Inicio > Configuración > Privacidad y seguridad > Ubicación.",
    "Activa \"Servicios de ubicación\".",
    "Activa también \"Permitir que las aplicaciones de escritorio accedan a tu ubicación\".",
    "Si el computador está conectado por cable, conéctalo a una red Wi-Fi: sin Wi-Fi muchos computadores no saben dónde están.",
    "Vuelve aquí y pulsa \"Verificar de nuevo\".",
  ],
  mac: [
    "Abre Ajustes del Sistema > Privacidad y seguridad > Localización.",
    "Activa \"Localización\" y, en la lista, activa tu navegador (Chrome, Safari o Edge).",
    "Conecta el equipo a una red Wi-Fi.",
    "Vuelve aquí y pulsa \"Verificar de nuevo\".",
  ],
  android: [
    "Desliza desde arriba de la pantalla y activa \"Ubicación\".",
    "Si ya estaba activa, sal a un lugar con mejor señal o activa el Wi-Fi.",
    "Vuelve aquí y pulsa \"Verificar de nuevo\".",
  ],
  ios: [
    "Abre la app Ajustes > Privacidad y seguridad > Localización y actívala.",
    "Si ya estaba activa, sal a un lugar con mejor señal o activa el Wi-Fi.",
    "Vuelve aquí y pulsa \"Verificar de nuevo\".",
  ],
  other: [
    "Activa la ubicación en la configuracion de tu equipo.",
    "Conéctate a una red Wi-Fi.",
    "Vuelve aquí y pulsa \"Verificar de nuevo\".",
  ],
};

export function getLocationHelp(status, platform) {
  const key = BROWSER_PERMISSION_STEPS[platform] ? platform : "other";

  if (status === LOCATION_STATUS.denied) {
    return {
      title: "La ubicación está bloqueada en el navegador",
      intro: "El acta necesita la ubicación para enviarse. Desbloquéala así:",
      steps: BROWSER_PERMISSION_STEPS[key],
    };
  }

  if (status === LOCATION_STATUS.timeout || status === LOCATION_STATUS.unavailable) {
    const isComputer = key === "windows" || key === "mac";
    return {
      title: "Tu equipo no está entregando la ubicación",
      intro: isComputer
        ? "El navegador sí tiene permiso, pero la ubicación del computador está apagada o no logra ubicarse. Revisa esto:"
        : "El navegador sí tiene permiso, pero el teléfono no logra ubicarse. Revisa esto:",
      steps: DEVICE_LOCATION_STEPS[key],
    };
  }

  if (status === LOCATION_STATUS.unsupported) {
    return {
      title: "Este navegador no puede dar la ubicación",
      intro: "Abre esta página en Google Chrome, Edge o Safari actualizado e inténtalo de nuevo.",
      steps: [],
    };
  }

  return {
    title: "Activa la ubicación",
    intro: "Pulsa \"Activar ubicación\" y, cuando el navegador lo pregunte, elige \"Permitir\".",
    steps: [],
  };
}

const BANNER_COPY = {
  [LOCATION_STATUS.idle]: { tone: "info", text: "Revisando la ubicación del dispositivo..." },
  [LOCATION_STATUS.checking]: { tone: "info", text: "Buscando tu ubicación... puede tardar unos segundos." },
  [LOCATION_STATUS.ready]: { tone: "ok", text: "Ubicación lista. Ya puedes enviar el acta." },
  [LOCATION_STATUS.prompt]: {
    tone: "warn",
    text: "El acta necesita tu ubicación. Actívala antes de firmar para no tener problemas al enviar.",
  },
  [LOCATION_STATUS.denied]: { tone: "error", text: "La ubicación está bloqueada. Sin ella el acta no se puede enviar." },
  [LOCATION_STATUS.timeout]: { tone: "error", text: "Tu equipo no está entregando la ubicación." },
  [LOCATION_STATUS.unavailable]: { tone: "error", text: "Tu equipo no está entregando la ubicación." },
  [LOCATION_STATUS.unsupported]: { tone: "error", text: "Este navegador no puede dar la ubicación." },
};

export function LocationBanner({ status, onActivate, onOpenHelp, disabled }) {
  const copy = BANNER_COPY[status] || BANNER_COPY[LOCATION_STATUS.idle];
  const needsAction = copy.tone === "warn" || copy.tone === "error";

  return (
    <div className={`location-banner is-${copy.tone} no-print`} role="status" aria-live="polite">
      <span className="location-banner-dot" aria-hidden="true" />
      <p className="location-banner-text">{copy.text}</p>
      {status === LOCATION_STATUS.prompt ? (
        <button type="button" className="accent" onClick={onActivate} disabled={disabled}>
          Activar ubicación
        </button>
      ) : null}
      {needsAction && status !== LOCATION_STATUS.prompt ? (
        <button type="button" className="accent" onClick={onOpenHelp} disabled={disabled}>
          Cómo solucionarlo
        </button>
      ) : null}
    </div>
  );
}

export function LocationHelpModal({ status, platform, onRetry, onClose }) {
  const help = getLocationHelp(status, platform);
  const isChecking = status === LOCATION_STATUS.checking;
  const isReady = status === LOCATION_STATUS.ready;

  return (
    <div className="modal-backdrop no-print" role="presentation" onClick={onClose}>
      <section
        className="glass-card legal-modal location-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-help-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="legal-modal-header">
          <h2 id="location-help-title">{isReady ? "Ubicación lista" : help.title}</h2>
        </header>

        <div className="legal-modal-content">
          {isReady ? (
            <p>Listo, ya tenemos tu ubicación. Cierra este aviso y pulsa «Guardar PDF» otra vez.</p>
          ) : (
            <>
              <p>{help.intro}</p>
              {help.steps.length ? (
                <ol className="location-steps">
                  {help.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              ) : null}
              {isChecking ? <p className="location-checking">Buscando tu ubicación...</p> : null}
            </>
          )}
        </div>

        <div className="legal-modal-actions">
          {isReady ? (
            <button type="button" className="accent" onClick={onClose}>
              Entendido
            </button>
          ) : (
            <>
              <button type="button" className="ghost" onClick={onClose}>
                Cerrar
              </button>
              <button type="button" className="accent" onClick={onRetry} disabled={isChecking}>
                {status === LOCATION_STATUS.prompt ? "Activar ubicación" : "Verificar de nuevo"}
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
