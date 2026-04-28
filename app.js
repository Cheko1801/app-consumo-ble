let device = null;
let server = null;
let characteristic = null;

const SERVICE_UUID = "0000ffe0-0000-1000-8000-00805f9b34fb";
const CHARACTERISTIC_UUID = "0000ffe1-0000-1000-8000-00805f9b34fb";

const statusText = document.getElementById("status");
const logText = document.getElementById("log");

const estadoText = document.getElementById("estado");
const relayText = document.getElementById("relay");
const voltajeText = document.getElementById("voltaje");
const corrienteText = document.getElementById("corriente");
const wattsText = document.getElementById("watts");
const energiaText = document.getElementById("energia");

const decoder = new TextDecoder("utf-8");
const encoder = new TextEncoder();

let buffer = "";

async function conectarBluetooth() {
  try {
    if (!navigator.bluetooth) {
      alert("Este navegador no soporta Web Bluetooth. Usa Chrome en Android.");
      return;
    }

    statusText.textContent = "Estado: Buscando HM-10...";

    device = await navigator.bluetooth.requestDevice({
      filters: [
        { namePrefix: "HM" },
        { namePrefix: "HMSoft" }
      ],
      optionalServices: [SERVICE_UUID]
    });

    device.addEventListener("gattserverdisconnected", desconectado);

    statusText.textContent = "Estado: Conectando...";

    server = await device.gatt.connect();

    const service = await server.getPrimaryService(SERVICE_UUID);

    characteristic = await service.getCharacteristic(CHARACTERISTIC_UUID);

    await characteristic.startNotifications();

    characteristic.addEventListener("characteristicvaluechanged", recibirDatos);

    statusText.textContent = "Estado: Conectado a " + device.name;

    escribirLog("Conectado correctamente");

    enviarComando("GET");
  } catch (error) {
    statusText.textContent = "Estado: Error de conexión";
    escribirLog("Error: " + error);
  }
}

function desconectarBluetooth() {
  if (device && device.gatt.connected) {
    device.gatt.disconnect();
  }

  desconectado();
}

function desconectado() {
  statusText.textContent = "Estado: Desconectado";
  characteristic = null;
  escribirLog("Dispositivo desconectado");
}

async function enviarComando(comando) {
  if (!characteristic) {
    alert("Primero conecta el HM-10");
    return;
  }

  const texto = comando + "\n";

  const datos = encoder.encode(texto);

  await characteristic.writeValue(datos);

  escribirLog("Enviado: " + comando);
}

function recibirDatos(event) {
  const value = event.target.value;

  const texto = decoder.decode(value);

  buffer += texto;

  if (buffer.includes("\n")) {
    const lineas = buffer.split("\n");

    for (let i = 0; i < lineas.length - 1; i++) {
      procesarLinea(lineas[i].trim());
    }

    buffer = lineas[lineas.length - 1];
  }
}

function procesarLinea(linea) {
  if (linea.length === 0) {
    return;
  }

  escribirLog("Recibido: " + linea);

  try {
    const datos = JSON.parse(linea);

    if (datos.estado !== undefined) {
      estadoText.textContent = datos.estado;
    }

    if (datos.relay !== undefined) {
      relayText.textContent = datos.relay === 1 ? "ON" : "OFF";
    }

    if (datos.voltaje !== undefined) {
      voltajeText.textContent = Number(datos.voltaje).toFixed(2) + " V";
    }

    if (datos.corriente !== undefined) {
      corrienteText.textContent = Number(datos.corriente).toFixed(3) + " A";
    }

    if (datos.watts !== undefined) {
      wattsText.textContent = Number(datos.watts).toFixed(2) + " W";
    }

    if (datos.energiaWh !== undefined) {
      energiaText.textContent = Number(datos.energiaWh).toFixed(4) + " Wh";
    }
  } catch (error) {
    // Si no es JSON, solo se queda en el log.
  }
}

function escribirLog(texto) {
  logText.textContent += texto + "\n";
  logText.scrollTop = logText.scrollHeight;
}

document.getElementById("btnConnect").addEventListener("click", conectarBluetooth);

document.getElementById("btnDisconnect").addEventListener("click", desconectarBluetooth);

document.getElementById("btnGet").addEventListener("click", () => {
  enviarComando("GET");
});

document.getElementById("btnOn").addEventListener("click", () => {
  enviarComando("ON");
});

document.getElementById("btnOff").addEventListener("click", () => {
  enviarComando("OFF");
});

document.getElementById("btnReset").addEventListener("click", () => {
  enviarComando("RESET");
});

document.getElementById("btnCal").addEventListener("click", () => {
  enviarComando("CAL");
});

document.getElementById("btnSetVoltaje").addEventListener("click", () => {
  const voltaje = document.getElementById("inputVoltaje").value;

  enviarComando("V" + voltaje);
});