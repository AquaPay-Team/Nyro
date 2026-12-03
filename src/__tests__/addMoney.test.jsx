import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import AddMoneyView from '../features/services/AddMoneyView'

afterEach(() => {
  cleanup()
})

describe('AddMoneyView', () => {
  it('renders all 6 settlement plans and invokes callbacks on Select Plan', () => {
    const onSelectPlanModal = vi.fn()
    const onShowToast = vi.fn()
    const onBackToDashboard = vi.fn()

    render(
      <AddMoneyView
        onBackToDashboard={onBackToDashboard}
        onSelectPlanModal={onSelectPlanModal}
        onShowToast={onShowToast}
      />
    )

    expect(screen.getByText('Silver 1')).toBeTruthy()
    expect(screen.getByText('Diamond 3')).toBeTruthy()
    expect(screen.getByText('Silver 2')).toBeTruthy()
    expect(screen.getByText('Diamond 4')).toBeTruthy()
    expect(screen.getByText('Silver 5')).toBeTruthy()
    expect(screen.getByText('Silver 4')).toBeTruthy()

    const selectButtons = screen.getAllByRole('button', { name: 'Select Plan' })
    expect(selectButtons).toHaveLength(6)

    // Select second card (Diamond 3)
    fireEvent.click(selectButtons[1])

    expect(onShowToast).toHaveBeenCalledWith('Diamond 3 settlement plan selected')
    expect(onSelectPlanModal).toHaveBeenCalledWith('Add Money (Diamond 3)')
    expect(screen.getByRole('button', { name: 'Selected — Diamond 3' })).toBeTruthy()
  })
})
