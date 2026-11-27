import './style.css'
import { caballos } from './datos.js'

const tarjeta = document.getElementById('container')
const imagen = document.getElementById('caballoImagen')
const titulo = document.getElementById('titulo')
const descripcion = document.getElementById('descripcion')
const dorsal = document.getElementById('dorsal')
const cuota = document.getElementById('cuota')
const contador = document.getElementById('contador')
const saldoTexto = document.getElementById('saldo')
const mensaje = document.getElementById('mensaje')

const lateralAnterior = document.getElementById('lateralAnterior')
const lateralSiguiente = document.getElementById('lateralSiguiente')

const pantallaCarrera = document.getElementById('carrera')
const pista = document.getElementById('pista')
const carriles = document.getElementById('carriles')
const textoCarrera = document.getElementById('textoCarrera')
const btnVolver = document.getElementById('btnVolver')

const META = 0.967

let idActual = caballos[0].id
let saldo = 100
let enCarrera = false

function idVecino(salto) {
  const posicion = caballos.findIndex(c => c.id === idActual)
  return caballos[(posicion + salto + caballos.length) % caballos.length].id
}

function pintarLateral(boton, id) {
  const caballo = caballos.find(c => c.id === id)
  boton.querySelector('img').src = caballo.logo
  boton.querySelector('img').alt = `Logo de ${caballo.nombre}`
  boton.querySelector('span').textContent = caballo.nombre
  boton.style.borderColor = caballo.color
}

function mostrarCaballo(id) {
  const caballo = caballos.find(c => c.id === id)
  if (!caballo) return
  idActual = id

  imagen.src = caballo.imagen
  imagen.alt = `${caballo.nombre} galopando`
  titulo.textContent = caballo.nombre
  descripcion.textContent = caballo.descripcion
  dorsal.textContent = `Nº ${caballo.id}`
  cuota.textContent = `CUOTA x${caballo.cuota}`
  contador.textContent = `${caballos.indexOf(caballo) + 1} / ${caballos.length}`

  tarjeta.style.borderColor = caballo.color
  tarjeta.style.setProperty('--color', caballo.color)

  pintarLateral(lateralAnterior, idVecino(-1))
  pintarLateral(lateralSiguiente, idVecino(1))
}

function actualizarSaldo() {
  saldoTexto.textContent = `SALDO: ${saldo} €`
}

function crearCarriles() {
  caballos.forEach(caballo => {
    const carril = document.createElement('div')
    carril.className = 'carril'
    carril.id = `carril-${caballo.id}`

    const corredor = document.createElement('img')
    corredor.className = 'corredor'
    corredor.id = `corredor-${caballo.id}`
    corredor.src = caballo.imagen
    corredor.alt = caballo.nombre

    carril.append(corredor)
    carriles.append(carril)
  })
}

const esperar = (ms) => new Promise(resolve => setTimeout(resolve, ms))

function correr() {
  return new Promise(resolve => {
    const corredores = caballos.map(caballo => ({
      caballo,
      img: document.getElementById(`corredor-${caballo.id}`),
      progreso: 0,       // 0 = salida, 100 = meta
      velocidad: 0,      // % de pista por segundo
      proximoCambio: 0
    }))

    let anterior = performance.now()

    function frame(ahora) {
      const dt = (ahora - anterior) / 1000
      anterior = ahora

      for (const c of corredores) {
        // Cada poco tiempo cambia de ritmo al azar
        if (ahora > c.proximoCambio) {
          c.velocidad = 8 + Math.random() * 18
          c.proximoCambio = ahora + 300 + Math.random() * 500
        }
        c.progreso += c.velocidad * dt

        // El morro toca la meta cuando progreso = 100
        const recorrido = pista.clientWidth * META - c.img.offsetWidth
        c.img.style.left = `${Math.min(c.progreso, 100) / 100 * recorrido}px`
      }

      const llegados = corredores.filter(c => c.progreso >= 100)
      if (llegados.length > 0) {
        // Si cruzan varios en el mismo frame, gana el más adelantado
        const ganador = llegados.reduce((a, b) => (a.progreso > b.progreso ? a : b))
        ganador.img.classList.add('ganador')
        resolve(ganador.caballo)
        return
      }

      requestAnimationFrame(frame)
    }

    requestAnimationFrame(frame)
  })
}

async function apostar(cantidad) {
  if (enCarrera) return
  if (cantidad > saldo) {
    mensaje.textContent = 'No tienes saldo suficiente'
    return
  }

  enCarrera = true
  const elegido = caballos.find(c => c.id === idActual)
  saldo -= cantidad
  actualizarSaldo()

  // Colocar a todos en la salida y marcar tu carril
  caballos.forEach(caballo => {
    const img = document.getElementById(`corredor-${caballo.id}`)
    img.style.left = '0px'
    img.classList.remove('ganador')
    document.getElementById(`carril-${caballo.id}`)
      .classList.toggle('elegido', caballo.id === elegido.id)
  })

  btnVolver.classList.add('oculto')
  pantallaCarrera.classList.remove('oculto')

  for (const paso of ['3', '2', '1', '¡YA!']) {
    textoCarrera.textContent = `${cantidad} € a ${elegido.nombre}... ${paso}`
    await esperar(700)
  }

  const ganador = await correr()

  if (ganador.id === elegido.id) {
    const premio = Math.round(cantidad * elegido.cuota)
    saldo += premio
    textoCarrera.textContent = `¡${ganador.nombre} gana! Te llevas ${premio} €`
  } else {
    textoCarrera.textContent = `Gana ${ganador.nombre}. Pierdes ${cantidad} €`
  }

  mensaje.textContent = textoCarrera.textContent
  actualizarSaldo()
  btnVolver.classList.remove('oculto')
}

// ================== EVENTOS ==================

function navegar(salto) {
  if (!enCarrera) mostrarCaballo(idVecino(salto))
}

document.getElementById('btnAnterior').addEventListener('click', () => navegar(-1))
document.getElementById('btnSiguiente').addEventListener('click', () => navegar(1))
lateralAnterior.addEventListener('click', () => navegar(-1))
lateralSiguiente.addEventListener('click', () => navegar(1))

document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') navegar(-1)
  if (e.key === 'ArrowRight') navegar(1)
})

document.querySelectorAll('.apuesta').forEach(boton => {
  boton.addEventListener('click', () => apostar(Number(boton.dataset.cantidad)))
})

btnVolver.addEventListener('click', () => {
  pantallaCarrera.classList.add('oculto')
  enCarrera = false
})

// ================== INICIO ==================
crearCarriles()
mostrarCaballo(idActual)
actualizarSaldo()
