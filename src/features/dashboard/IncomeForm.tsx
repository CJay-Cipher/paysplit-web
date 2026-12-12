import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { FormError } from '@/components/ui/Feedback'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/toast-context'
import { errorMessage } from '@/lib/api'
import { ordinal } from '@/lib/format'
import { koboToNairaInput, nairaToKobo } from '@/lib/money'
import { useSaveIncome } from './api'
import type { Income } from './types'

const schema = z.object({
  employerName: z.string().trim().min(1, 'Enter your employer or income source').max(120, 'Use 120 characters or fewer'),
  monthlyAmount: z.string().refine((v) => {
    const kobo = nairaToKobo(v)
    return kobo !== null && kobo > 0
  }, 'Enter your monthly salary, greater than ₦0'),
  paydayDay: z.string().min(1, 'Choose the day you are usually paid'),
})
type Values = z.infer<typeof schema>

const DAYS = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: `${ordinal(i + 1)} of every month` }))

interface IncomeFormProps {
  income?: Income | null
  submitLabel?: string
  onSaved?: () => void
}

/** Salary income source: the baseline every split rule is checked against. Used by the setup wizard and Settings. */
export function IncomeForm({ income, submitLabel = 'Save salary details', onSaved }: IncomeFormProps) {
  const toast = useToast()
  const save = useSaveIncome()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      employerName: income?.employerName ?? '',
      monthlyAmount: income ? koboToNairaInput(income.monthlyAmount) : '',
      paydayDay: income ? String(income.paydayDay) : '',
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await save.mutateAsync({
        employerName: values.employerName.trim(),
        monthlyAmount: nairaToKobo(values.monthlyAmount) ?? 0,
        paydayDay: Number(values.paydayDay),
      })
      toast.success('Salary details saved.')
      onSaved?.()
    } catch (e) {
      setFormError(errorMessage(e))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <Field label="Employer or income source" error={errors.employerName?.message} required>
        <Input placeholder="e.g. Acme Ltd" maxLength={120} autoComplete="organization" {...register('employerName')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Monthly salary" error={errors.monthlyAmount?.message} required>
          {(a11y) => (
            <Controller control={control} name="monthlyAmount" render={({ field }) => <MoneyInput {...a11y} value={field.value} onValueChange={field.onChange} />} />
          )}
        </Field>
        <Field label="Payday" error={errors.paydayDay?.message} required>
          {(a11y) => (
            <Controller
              control={control}
              name="paydayDay"
              render={({ field }) => <Select {...a11y} value={field.value} onValueChange={field.onChange} placeholder="Select day" options={DAYS} />}
            />
          )}
        </Field>
      </div>
      <Button type="submit" size="lg" loading={isSubmitting} className="sm:self-end">
        {submitLabel}
      </Button>
    </form>
  )
}
