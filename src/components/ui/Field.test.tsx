import { render, screen } from '@testing-library/react'
import { Controller, useForm } from 'react-hook-form'
import { Field, Input } from './Field'
import { MoneyInput } from './MoneyInput'

function Wrapped() {
  const { control } = useForm({ defaultValues: { amount: '' } })
  return (
    <Field label="Budget target" error="Enter a target" hint="Ignored while an error shows">
      {(a11y) => <Controller control={control} name="amount" render={({ field }) => <MoneyInput {...a11y} value={field.value} onValueChange={field.onChange} />} />}
    </Field>
  )
}

describe('Field', () => {
  it('links the label to a plain input', () => {
    render(
      <Field label="Email">
        <Input />
      </Field>,
    )
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  it('links the label to a control wrapped in a form Controller', () => {
    render(<Wrapped />)
    expect(screen.getByLabelText('Budget target')).toBeInTheDocument()
  })

  it('marks the control invalid and describes it with the error', () => {
    render(<Wrapped />)
    const input = screen.getByLabelText('Budget target')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Enter a target')
  })
})
