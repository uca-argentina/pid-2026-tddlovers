import { Component } from 'react'
import { Link } from 'react-router-dom'
import Banner from '../../components/Banner.jsx'
import FormField from '../../components/FormField.jsx'
import { SpinnerIcon } from '../../components/icons.jsx'
import {
  createDiscountOffer,
  deleteDiscountOffer,
  fetchMyDiscountOffers,
  fetchMyPacks,
  fetchPackOffers,
} from '../../api/client.js'
import './DiscountsPage.css'

const MAX_PERCENTAGE = 99

const EMPTY_FORM = { discountPercentage: ''}

function parseIntField(text) {
  return /^\d+$/.test(String(text).trim()) ? Number(text) : NaN
}

class DiscountsPage extends Component {
  state = {
    loading: true,
    error: null,
    offers: [],
    form: EMPTY_FORM,
    touched: {},
    saving: false,
    saveError: null,
    removing: null,
  }

  fetchToken = 0

  componentDidMount() {
    this.load()
  }

  componentDidUpdate(prevProps) {
    if (prevProps.viewRole !== this.props.viewRole || prevProps.user !== this.props.user) {
      this.load()
    }
  }

  componentWillUnmount() {
    this.fetchToken += 1
  }

  esDocente() {
    return this.props.viewRole === 'teacher'
  }

  /**
   * Carga según el rol: el docente sus ofertas (GET /api/teachers/me/packs)
   * → `offers`; el alumno sus paquetes (GET /api/packs/mine) y el catálogo
   * (GET /api/packs) → `myPacks` y `catalog`. Sin usuario no pide nada.
   */
  load = () => {
    if (!this.props.user) {
      this.setState({ loading: false })
      return
    }
    const token = ++this.fetchToken
    this.setState({ loading: true, error: null })

    const pedido = this.esDocente()
      ? fetchMyDiscountOffers().then((offers) => ({ offers: Array.isArray(offers) ? offers : [] }))
      : Promise.all([fetchMyPacks(), fetchPackOffers()]).then(([myPacks, catalog]) => ({
          myPacks: Array.isArray(myPacks) ? myPacks : [],
          catalog: Array.isArray(catalog) ? catalog : [],
        }))

    pedido
      .then((data) => {
        if (token !== this.fetchToken) return
        this.setState({ ...data, loading: false })
      })
      .catch((error) => {
        if (token !== this.fetchToken) return
        this.setState({
          loading: false,
          error: error.message || 'No se pudo cargar el descuento.',
        })
      })
  }

  // --- Docente --------------------------------------------------------------

  getFormErrors() {
    const { discountPercentage } = this.state.form
    const errors = {}

    const porcentaje = parseIntField(discountPercentage)
    if (Number.isNaN(porcentaje) || porcentaje < 1 || porcentaje > MAX_PERCENTAGE) {
      errors.discountPercentage = `Entre 1 y ${MAX_PERCENTAGE}.`
    }
    return errors
  }

  handleFormChange = (field) => (event) => {
    const value = event.target.value
    this.setState((prev) => ({ form: { ...prev.form, [field]: value }, saveError: null }))
  }

  handleFormBlur = (field) => () => {
    this.setState((prev) => ({ touched: { ...prev.touched, [field]: true } }))
  }

  /**
   * Valida el formulario (getFormErrors) y crea la oferta con
   * createPackOffer → POST /api/teachers/me/packs (precio en centavos con
   * parseMoney). La oferta devuelta se agrega a `offers`.
   */
  handleCreate = (event) => {
    event.preventDefault()
    if (this.state.saving) return
    const errors = this.getFormErrors()
    if (Object.keys(errors).length > 0) {
      this.setState({
        touched: { discountPercentage: true },
      })
      return
    }

    const { discountPercentage } = this.state.form
    this.setState({ saving: true, saveError: null })
    createDiscountOffer({
      discountPercentage: Number(discountPercentage),
    })
      .then((offer) => {
        this.setState((prev) => ({
          saving: false,
          offers: [...prev.offers, offer],
          form: EMPTY_FORM,
          touched: {},
        }))
      })
      .catch((error) => {
        this.setState({
          saving: false,
          saveError: error.message || 'No se pudo guardar el paquete.',
        })
      })
  }

  /**
   * Desactiva una oferta (DELETE /api/teachers/me/packs/:id) y la saca de `offers`.
   * FILTRO: una desactivada no se lista más (regla del backend: solo manda las activas).
   */
  handleRemove = (offer) => () => {
    if (this.state.removing) return
    this.setState({ removing: offer.id, error: null })
    deleteDiscountOffer(offer.id)
      .then(() => {
        this.setState((prev) => ({
          removing: null,
          offers: prev.offers.filter((item) => String(item.id) !== String(offer.id)),
        }))
      })
      .catch((error) => {
        this.setState({
          removing: null,
          error: error.message || 'No se pudo quitar el descuento.',
        })
      })
  }

  renderTeacher() {
    const { offers, form, touched, saving, saveError, removing } = this.state
    const errors = this.getFormErrors()
    const ofrecesDescuento = offers.length !== 0

    return (
      <>
        <section className="packs-section" aria-labelledby="packs-mine">
          <h2 className="packs-section-title" id="packs-mine">
            Descuentos que ofrecés
          </h2>
          {!ofrecesDescuento ? (
            <p className="packs-empty">Todavía no ofrecés ningún descuento.</p>
          ) : (
            <ul className="packs-list">
              {offers.map((offer) => (
                <li key={offer.id} className="pack-card">
                  <div className="pack-card-head">
                    <span className="pack-card-title">
                      {offer.discountPercentage}% de descuento
                    </span>
                  </div>
                  <div className="pack-card-actions">
                    <button
                      type="button"
                      className="pack-action is-danger"
                      onClick={this.handleRemove(offer)}
                      disabled={Boolean(removing)}
                      aria-label={`Dejar de ofrecer`}
                    >
                      {removing === offer.id ? <SpinnerIcon className="spin" /> : null}
                      Dejar de ofrecer 
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        
        {ofrecesDescuento ? null : 
        <section className="packs-section" aria-labelledby="packs-new">
          <h2 className="packs-section-title" id="packs-new">
            Nuevo descuento
          </h2>
          <form className="pack-form" onSubmit={this.handleCreate} noValidate>
            <p className="packs-hint">
              Sirve para los alumnos que nunca tuvieron una clase con vos
            </p>
            <div className="pack-form-fields">
              <FormField
                label="Porcentaje de descuento"
                inputMode="numeric"
                value={form.discountPercentage}
                onChange={this.handleFormChange('discountPercentage')}
                onBlur={this.handleFormBlur('discountPercentage')}
                touched={touched.discountPercentage}
                error={errors.discountPercentage}
              />
            </div>
            {saveError ? <Banner type="danger">{saveError}</Banner> : null}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <SpinnerIcon className="spin" /> : null}
              Ofrecer descuento
            </button>
          </form>
        </section>}
      </>
    )
  }

  renderBody() {
    const { loading, error } = this.state
    if (!this.props.user) {
      return (
        <div className="packs-empty">
          <p>Iniciá sesión para ver los descuentos.</p>
          <Link className="auth-link" to="/ingresar">
            Ir al login
          </Link>
        </div>
      )
    }
    if (loading) {
      return (
        <p className="packs-empty">
          <SpinnerIcon className="spin" />
          Cargando descuentos...
        </p>
      )
    }
    return (
      <>
        {error ? <Banner type="danger">{error}</Banner> : null}
        {this.renderTeacher()}
      </>
    )
  }

  render() {
    return (
      <div className="packs-page">
        <h1 className="packs-title">Descuentos de clases</h1>
        <p className="packs-subtitle">
          Ofrecé un descuento para los alumnos que no hayan tenido una clase con vos.
        </p>
        {this.renderBody()}
      </div>
    )
  }
}

DiscountsPage.defaultProps = {
  viewRole: 'teacher',
}

export default DiscountsPage
