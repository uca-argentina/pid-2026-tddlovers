import { Component } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { BrandMark } from './BrandLogo.jsx'
import SearchBar from './SearchBar.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import {
  BookIcon,
  CalendarIcon,
  ClipboardIcon,
  ClockIcon,
  HeartIcon,
  ListCheckIcon,
  NeuronIcon,
  UserIcon,
  UsersIcon,
} from './icons.jsx'
import withViewport from '../routes/withViewport.jsx'
import { getInitials } from '../utils/user.js'
import './NavBar.css'

/**
 * Barra lateral fija: la marca arriba, el buscador (solo para el alumno), los
 * destinos de la app con ícono y etiqueta, y abajo el interruptor de tema. Se monta una sola
 * vez desde AppLayout, así que navegar entre pantallas no la remonta (el
 * texto del buscador no se pierde).
 *
 * Es oscura en los dos temas (tokens --color-sidebar-*), como el diseño.
 *
 * Entre 700 y 900px (tablets) el CSS la pasa a una barra horizontal abajo,
 * solo con íconos, con el mismo markup. En el
 * teléfono (≤700px) sí se mide el viewport: withViewport baja `mobile` y
 * render() devuelve otra barra (renderMobile), ver abajo.
 *
 * Usa <NavLink>, que es un componente común y no un hook, así que no hace
 * falta ningún puente para poder seguir siendo un class component. El
 * `className` de NavLink acepta una función: no es un hook, es una render
 * prop.
 *
 * En el teléfono (`mobile`) es otra barra: la cápsula flotante de abajo con
 * cinco pestañas como en iOS, sin marca ni buscador (el buscador vive en la
 * pantalla de Reservar y el tema en el Perfil). Favoritos no entra en cinco:
 * se llega desde el Perfil, igual que a Tareas y a Neuronas.
 *
 * Props: viewRole y user (de AppLayout, que los recibe de App) y mobile (de
 * withViewport). Sin fetch propio (SearchBar pide lo suyo).
 */
class NavBar extends Component {
  getLinkClass = ({ isActive }) => `navbar-item ${isActive ? 'is-active' : ''}`

  renderMobile() {
    const { user, viewRole } = this.props
    const iniciales = getInitials(user)
    const perfil = (
      <NavLink to="/perfil" className={this.getLinkClass} aria-label="Mi perfil">
        {iniciales ? (
          <span className="navbar-avatar" aria-hidden="true">
            {iniciales}
          </span>
        ) : (
          <UserIcon />
        )}
        <span className="navbar-item-label">Perfil</span>
      </NavLink>
    )

    if (viewRole === 'admin') {
      return (
        <header className="navbar is-mobile">
          <nav className="navbar-nav" aria-label="Secciones">
            <NavLink to="/admin" className={this.getLinkClass} aria-label="Revisar docentes">
              <UsersIcon />
              <span className="navbar-item-label">Docentes</span>
            </NavLink>
            {perfil}
          </nav>
        </header>
      )
    }

    // "Disponibilidad" no entra en una pestaña de 70px: el docente la ve como
    // "Horarios", que es lo que carga ahí.
    const esDocente = viewRole === 'teacher'
    return (
      <header className="navbar is-mobile">
        <nav className="navbar-nav" aria-label="Secciones">
          <NavLink to="/" end className={this.getLinkClass} aria-label="Mi calendario">
            <CalendarIcon />
            <span className="navbar-item-label">Calendario</span>
          </NavLink>
          <NavLink to="/disponibilidad" className={this.getLinkClass} aria-label="Disponibilidad">
            <ClockIcon />
            <span className="navbar-item-label">{esDocente ? 'Horarios' : 'Reservar'}</span>
          </NavLink>
          <NavLink to="/reservas" className={this.getLinkClass} aria-label="Mis reservas">
            <ListCheckIcon />
            <span className="navbar-item-label">Reservas</span>
          </NavLink>
          <NavLink to="/paquetes" className={this.getLinkClass} aria-label="Paquetes de clases">
            <BookIcon />
            <span className="navbar-item-label">Paquetes</span>
          </NavLink>
          {perfil}
        </nav>
      </header>
    )
  }

  render() {
    if (this.props.mobile) return this.renderMobile()

    // La pantalla es la misma para los dos roles, pero lo que se va a hacer
    // ahí no: el docente carga los horarios que da y el alumno busca uno para
    // reservar. El aria-label sí queda igual para los dos.
    // FILTRO: qué ve cada rol en la barra (regla de pantalla; el backend
    // igual rechaza lo que no le toca): el buscador solo el alumno, el admin
    // solo /admin, y Favoritos no lo ve el docente.
    const esDocente = this.props.viewRole === 'teacher'
    const esAdmin = this.props.viewRole === 'admin'
    const etiquetaDisponibilidad = esDocente ? 'Disponibilidad' : 'Reservar'
    // Sin sesión no hay nombre que mostrar (y el link lleva al cartel de
    // "iniciá sesión"), así que ahí se cae a la etiqueta genérica en vez de
    // dejar el renglón vacío. El apellido puede faltar: se arma con filter
    // para no terminar con un espacio colgando.
    const { user } = this.props
    const nombreCompleto = [user?.nombre, user?.apellido].filter(Boolean).join(' ')
    const etiquetaPerfil = nombreCompleto || 'Mi perfil'
    // Las mismas iniciales que el avatar del perfil. Si vienen vacías (sin
    // sesión) se dibuja el ícono genérico, que es lo único que se puede
    // mostrar cuando todavía no se sabe quién es.
    const iniciales = getInitials(user)

    return (
      <header className="navbar">
        {/* El buscador y la marca se esconden en la barra de abajo del
            teléfono; el buscador reaparece arriba del contenido. */}
        <div className="navbar-brand">
          {/* La marca lleva al calendario, la pantalla de entrada (al admin,
              "/" lo manda a su revisión). El botón de tema queda afuera del
              link: tocarlo no tiene que navegar. */}
          <Link to="/" className="navbar-brand-link" aria-label="Ir al calendario">
            <BrandMark className="navbar-brand-mark" />
            <span className="navbar-brand-name">BookIt</span>
          </Link>
          <ThemeToggle />
        </div>

        {/* Buscar docentes o materias es para reservar: el docente y el admin
            no tienen nada que hacer con eso. */}
        {esDocente || esAdmin ? null : (
          <div className="navbar-search">
            <SearchBar />
          </div>
        )}

        {/* El admin no da ni toma clases: su único destino es revisar
            docentes. */}
        {esAdmin ? (
          <nav className="navbar-nav">
            <NavLink to="/admin" className={this.getLinkClass} aria-label="Revisar docentes">
              <UsersIcon />
              <span className="navbar-item-label">Docentes</span>
            </NavLink>
          </nav>
        ) : (
          <nav className="navbar-nav">
            {/* `end` para que "/" no quede activo en todas las rutas. */}
            <NavLink to="/" end className={this.getLinkClass} aria-label="Mi calendario">
              <CalendarIcon />
              <span className="navbar-item-label">Calendario</span>
            </NavLink>
            <NavLink to="/disponibilidad" className={this.getLinkClass} aria-label="Disponibilidad">
              <ClockIcon />
              <span className="navbar-item-label">{etiquetaDisponibilidad}</span>
            </NavLink>
            <NavLink to="/reservas" className={this.getLinkClass} aria-label="Mis reservas">
              <ListCheckIcon />
              <span className="navbar-item-label">Reservas</span>
            </NavLink>
            <NavLink to="/tareas" className={this.getLinkClass} aria-label="Tareas">
              <ClipboardIcon />
              <span className="navbar-item-label">Tareas</span>
            </NavLink>
            <NavLink to="/neuronas" className={this.getLinkClass} aria-label="Mis neuronas">
              <NeuronIcon />
              <span className="navbar-item-label">Neuronas</span>
            </NavLink>
            <NavLink to="/paquetes" className={this.getLinkClass} aria-label="Paquetes de clases">
              <BookIcon />
              <span className="navbar-item-label">Paquetes</span>
            </NavLink>
            {/* Los favoritos son del alumno: el docente no tiene a quién marcar. */}
            {esDocente ? null : (
              <NavLink to="/favoritos" className={this.getLinkClass} aria-label="Mis favoritos">
                <HeartIcon />
                <span className="navbar-item-label">Favoritos</span>
              </NavLink>
            )}
            {esDocente ?  (
              <NavLink to="/descuentos" className={this.getLinkClass} aria-label="Mis alumnos nuevos">
                <HeartIcon />
                <span className="navbar-item-label">Mis alumnos nuevos</span>
              </NavLink>
            ) : null }
          </nav>
        )}

        <div className="navbar-foot">
          <NavLink to="/perfil" className={this.getLinkClass} aria-label="Mi perfil">
            {iniciales ? (
              <span className="navbar-avatar" aria-hidden="true">
                {iniciales}
              </span>
            ) : (
              <UserIcon />
            )}
            <span className="navbar-item-label">{etiquetaPerfil}</span>
          </NavLink>
        </div>
      </header>
    )
  }
}

NavBar.defaultProps = {
  viewRole: 'student',
  mobile: false,
}

export default withViewport(NavBar)
