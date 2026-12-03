import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ServiceWorkspaceView from '../features/services/ServiceWorkspaceView'

afterEach(() => {
  cleanup()
})

describe('ServiceWorkspaceView', () => {
  it('renders routed BBPS workspace, validates required fields, and submits transaction', async () => {
    const onSubmitEntry = vi.fn().mockResolvedValue(undefined)
    const onShowToast = vi.fn()

    render(
      <MemoryRouter initialEntries={['/user/services/bbps']}>
        <Routes>
          <Route
            path="/user/services/:serviceSlug"
            element={
              <ServiceWorkspaceView
                onSubmitEntry={onSubmitEntry}
                onShowToast={onShowToast}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('BBPS Utility Bill Payments')).toBeTruthy()

    // Missing consumer number triggers validation message
    fireEvent.click(screen.getByRole('button', { name: 'Process BBPS' }))
    expect(screen.getByText('Please enter Consumer / Account Number.')).toBeTruthy()

    // Fill consumer number and click preset ₹3,500
    fireEvent.change(screen.getByPlaceholderText('Enter consumer number'), {
      target: { value: 'CA-99887766' },
    })
    fireEvent.click(screen.getByRole('button', { name: '₹3,500' }))
    fireEvent.click(screen.getByRole('button', { name: 'Process BBPS' }))

    await waitFor(() => {
      expect(onSubmitEntry).toHaveBeenCalledWith({
        amount: '3500.00',
        product: 'BBPS Electricity / Utility',
      })
    })
  })
})
