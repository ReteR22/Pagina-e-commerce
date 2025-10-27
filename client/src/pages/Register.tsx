import { Formik, Form, Field, ErrorMessage } from 'formik'
import { useMemo } from 'react'
import * as Yup from 'yup'
import { useAuth } from '../hooks/useAuth'
import { useI18n } from '../context/I18nContext'

// Definir el esquema dentro del componente para usar i18n

export default function Register() {
  const { register } = useAuth()
  const { t, lang } = useI18n()
  const schema = useMemo(() => {
    return Yup.object({
      name: Yup.string().min(2, t('yup_min_2_chars')).required(t('yup_required')),
      email: Yup.string().email(t('yup_email_invalid')).required(t('yup_required')),
      password: Yup.string().min(6, t('yup_min_6_chars')).required(t('yup_required')),
    })
  }, [lang, t])
  return (
    <section className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-4">{t('register_title')}</h1>
      <Formik
        initialValues={{ name: '', email: '', password: '' }}
        validationSchema={schema}
        onSubmit={async (values, { setSubmitting }) => {
          try {
            await register(values.name, values.email, values.password)
          } finally {
            setSubmitting(false)
          }
        }}
      >
        {({ isSubmitting }) => (
          <Form className="card p-4 space-y-3">
            <label className="block">
              {t('register_name')}
              <Field name="name" className="w-full p-2 rounded border" />
              <ErrorMessage name="name" component="div" className="text-red-500 text-sm" />
            </label>
            <label className="block">
              {t('register_email')}
              <Field name="email" type="email" className="w-full p-2 rounded border" />
              <ErrorMessage name="email" component="div" className="text-red-500 text-sm" />
            </label>
            <label className="block">
              {t('register_password')}
              <Field name="password" type="password" className="w-full p-2 rounded border" />
              <ErrorMessage name="password" component="div" className="text-red-500 text-sm" />
            </label>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {t('register_submit')}
            </button>
          </Form>
        )}
      </Formik>
    </section>
  )
}