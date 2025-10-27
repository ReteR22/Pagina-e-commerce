import { Formik, Form, Field, ErrorMessage } from 'formik'
import { useMemo } from 'react'
import * as Yup from 'yup'
import { useAuth } from '../hooks/useAuth'
import { useNavigate, useLocation } from 'react-router-dom'
import { useI18n } from '../context/I18nContext'

// Definir el esquema dentro del componente para usar i18n

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { t, lang } = useI18n()
  const schema = useMemo(() => {
    return Yup.object({
      email: Yup.string().email(t('yup_email_invalid')).required(t('yup_required')),
      password: Yup.string().min(6, t('yup_min_6_chars')).required(t('yup_required')),
    })
  }, [lang, t])
  return (
    <section className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-4">{t('login_title')}</h1>
      <Formik
        initialValues={{ email: '', password: '' }}
        validationSchema={schema}
        onSubmit={async (values, { setSubmitting }) => {
          try {
            await login(values.email, values.password)
            const from = (location.state as any)?.from?.pathname
            navigate(from ?? '/', { replace: true })
          } finally {
            setSubmitting(false)
          }
        }}
      >
        {({ isSubmitting }) => (
          <Form className="card p-4 space-y-3">
            <label className="block">
              {t('login_email')}
              <Field name="email" type="email" className="w-full p-2 rounded border" />
              <ErrorMessage name="email" component="div" className="text-red-500 text-sm" />
            </label>
            <label className="block">
              {t('login_password')}
              <Field name="password" type="password" className="w-full p-2 rounded border" />
              <ErrorMessage name="password" component="div" className="text-red-500 text-sm" />
            </label>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {t('login_submit')}
            </button>
          </Form>
        )}
      </Formik>
    </section>
  )
}