import { Component } from 'react'
import { Link } from 'react-router-dom'
import Banner from '../../components/Banner.jsx'
import FavoriteButton from '../../components/FavoriteButton.jsx'
import { ChevronLeftIcon, ClockIcon, SpinnerIcon } from '../../components/icons.jsx'
import withViewport from '../../routes/withViewport.jsx'
import { agregarDescuento, activarDescuento, desactivarDescuento} from '../../api/client.js'
import './FavoritesPage.css'

/**
 * "Mis favoritos": los docentes que el alumno marcó con el corazón (desde el
 * tablero de Reservar o desde Mis reservas), con las materias que ofrecen y
 * un atajo a sus horarios.
 *
 * Solo vienen los docentes aprobados: si a uno lo dan de baja, el favorito
 * queda guardado pero no aparece acá hasta que lo vuelvan a aprobar.
 *
 * "Ver horarios" reusa el buscador: lleva al tablero con ?q=<nombre>, que lo
 * filtra por ese docente igual que si se lo hubiera buscado arriba.
 *
 * En el teléfono no es una pestaña: se llega desde el Perfil, así que arriba
 * va el "‹ Perfil" de iOS para volver.
 *
 * Ruta /favoritos (alumno; otro rol ve la lista vacía). No usa withFavorites:
 * pide la lista completa (con nombre y materias), no solo los ids.
 *
 * Props: viewRole (de App), mobile (de withViewport).
 *
 * Datos: fetchFavoriteTeachers → GET /api/favorites, al montar y al cambiar
 * viewRole. Sacar uno lo hace FavoriteButton (DELETE /api/favorites/:id).
 *
 * Estado: teachers (de GET /api/favorites), loading, error.
 */
class DescuentosPage extends Component {
  state = {
    students: [],
    loading: true,
    error: null,
    descuento: 0,
  }

  fetchToken = 0

  componentDidMount() {
    this.load()
  }

  componentDidUpdate(prevProps) {
    if (prevProps.viewRole !== this.props.viewRole) this.load()
  }

  componentWillUnmount() {
    this.fetchToken += 1
  }

  handleDescuento(){
    if(this.state.descuento>=1 && this.state.descuento<=99){
    const token = ++this.fetchToken

    this.setState({ loading: true, error: null })
    agregarDescuento(this.state.descuento)
      .then(() => {
        if (token !== this.fetchToken) return
        this.setState({loading: false })
      })
      .catch((error) => {
        if (token !== this.fetchToken) return
        this.setState({
          loading: false,
          error: error.message || 'No se pudieron cargar tus favoritos.',
        })
      })
    }
  }
    handleActivacion(){
    if(this.state.descuento>=1 && this.state.descuento<=99){
    const token = ++this.fetchToken

    this.setState({ loading: true, error: null })
    activarDescuento()
      .then(() => {
        if (token !== this.fetchToken) return
        this.setState({loading: false })
      })
      .catch((error) => {
        if (token !== this.fetchToken) return
        this.setState({
          loading: false,
          error: error.message || 'No se pudieron cargar tus favoritos.',
        })
      })
    }
  }
    handleDescativacion(){
    if(this.state.descuento>=1 && this.state.descuento<=99){
    const token = ++this.fetchToken

    this.setState({ loading: true, error: null })
    desactivarDescuento()
      .then(() => {
        if (token !== this.fetchToken) return
        this.setState({loading: false })
      })
      .catch((error) => {
        if (token !== this.fetchToken) return
        this.setState({
          loading: false,
          error: error.message || 'No se pudieron cargar tus favoritos.',
        })
      })
    }
  }
  load() {
    const token = ++this.fetchToken

  }


  renderBody() {

  }

  render() {
    return (
      <div className="favorites-page">
        {this.props.mobile ? (
          <Link to="/perfil" className="favorites-back">
            <ChevronLeftIcon />
            Perfil
          </Link>
        ) : null}
        <h1 className="favorites-title">Mis estudiantes nuevos</h1>
        <p className="favorites-subtitle">
          Los alumnos nuevos. Aplicale un descuento
        </p>
        {this.state.error ? <Banner type="danger">{this.state.error}</Banner> : null}
        {this.renderBody()}
        <input 
        type="number"
        value ={this.state.descuento}
        onChange={(e) => this.setState({descuento: e.target.value})}
        />
        <button onClick={() => this.handleDescuento()}>Aplicar</button>
        <button onClick={() => this.handleActivacion()}>Activar</button>
        <button onClick={() => this.handleDescativacion()}>Desactivar</button>
      </div>
    )
  }
}

DescuentosPage.defaultProps = {
  viewRole: 'teacher',
  mobile: false,
}

export default withViewport(DescuentosPage)
