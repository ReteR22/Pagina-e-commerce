import { Formik, Form, Field, ErrorMessage } from 'formik'
import { useMemo } from 'react'
import * as Yup from 'yup'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { useI18n } from '../context/I18nContext'

// Definir el esquema dentro del componente para usar i18n

export default function Contact() {
  const { t, lang } = useI18n()
  const schema = useMemo(() => {
    return Yup.object({
      name: Yup.string().required(t('yup_required')),
      email: Yup.string().email(t('yup_email_invalid')).required(t('yup_required')),
      message: Yup.string().min(10, t('yup_min_10_chars')).required(t('yup_required')),
    })
  }, [lang, t])
  return (
    <section className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-4">{t('contact_title')}</h1>
      <Formik
        initialValues={{ name: '', email: '', message: '' }}
        validationSchema={schema}
        onSubmit={async (values, { setSubmitting, resetForm }) => {
          try {
            await api.post('/api/contact', values)
            toast.success(t('contact_success'))
            resetForm()
          } catch (err: any) {
            toast.error(err?.response?.data?.message ?? t('contact_error'))
          } finally {
            setSubmitting(false)
          }
        }}
      >
        {({ isSubmitting }) => (
          <Form className="card p-4 space-y-3">
            <label className="block">
              {t('contact_name')}
              <Field name="name" className="w-full p-2 rounded border" />
              <ErrorMessage name="name" component="div" className="text-red-500 text-sm" />
            </label>
            <label className="block">
              {t('contact_email')}
              <Field name="email" type="email" className="w-full p-2 rounded border" />
              <ErrorMessage name="email" component="div" className="text-red-500 text-sm" />
            </label>
            <label className="block">
              {t('contact_message')}
              <Field as="textarea" rows={5} name="message" className="w-full p-2 rounded border" />
              <ErrorMessage name="message" component="div" className="text-red-500 text-sm" />
            </label>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {t('contact_submit')}
            </button>
          </Form>
        )}
      </Formik>
    </section>
  )
}