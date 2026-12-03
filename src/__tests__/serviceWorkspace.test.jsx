import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ServiceWorkspaceView from '../features/services/ServiceWorkspaceView'
import { userNavigationConfig } from '../config/roleNavigation'
import { services as dashboardServices } from '../data/dashboardData'

afterEach(() => {
  cleanup()
})

describe('ServiceWorkspaceView', () => {
  it('omits T360, UPI Request, and DMT from user panel Services navigation and dashboard grid', () => {
    const servicesMenu = userNavigationConfig.find((item) => item.id === 'sub-services')
    const menuLabels = (servicesMenu?.items || []).map((i) => i.label)
    expect(menuLabels).not.toContain('T360')
    expect(menuLabels).not.toContain('UPI Request')
    expect(menuLabels).not.toContain('DMT')
    expect(menuLabels).toContain('BBPS')

    const cardNames = dashboardServices.map((s) => s.name)
    expect(cardNames).not.toContain('T360')
    expect(cardNames).not.toContain('UPI Request')
    expect(cardNames).not.toContain('DMT')
    expect(cardNames).toContain('BBPS')
  })

  it('renders routed CMS workspace, validates required fields, and submits transaction', async () => {
    const onSubmitEntry = vi.fn().mockResolvedValue(undefined)
    const onShowToast = vi.fn()

    render(
      <MemoryRouter initialEntries={['/user/services/cms']}>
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

    expect(screen.getByText('Cash Management Services (CMS)')).toBeTruthy()

    // Missing agent/loan ID triggers validation message
    fireEvent.click(screen.getByRole('button', { name: 'Process CMS' }))
    expect(screen.getByText('Please enter Agent / Loan Account ID.')).toBeTruthy()

    // Fill agent ID and click preset ₹50,000
    fireEvent.change(screen.getByPlaceholderText('Enter loan / agent ID'), {
      target: { value: 'LN-99887766' },
    })
    fireEvent.click(screen.getByRole('button', { name: '₹50,000' }))
    fireEvent.click(screen.getByRole('button', { name: 'Process CMS' }))

    await waitFor(() => {
      expect(onSubmitEntry).toHaveBeenCalledWith({
        amount: '50000.00',
        product: 'Bank CMS Cash Collection',
      })
    })
  }, 15000)

  it('renders BBPS Services with Credit Card directory, Fetch Bill, PAN entry, and Pay submission', async () => {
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
      </MemoryRouter>,
    )

    expect(screen.getByText('BBPS Services')).toBeTruthy()
    expect(screen.queryByText('Transaction Details')).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Axis Bank Credit Card' }))
    expect(screen.getByRole('dialog')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Mobile Number'), {
      target: { value: '7412932564' },
    })
    fireEvent.change(screen.getByLabelText('Card Last 4 Digits'), {
      target: { value: '2002' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Bill' }))

    expect(await screen.findByText('Successfully')).toBeTruthy()
    expect(screen.getByText(/₹ 1,311\.32/)).toBeTruthy()

    const payButton = screen.getByRole('button', { name: 'Pay' })
    expect(payButton.disabled).toBe(true)

    fireEvent.change(screen.getByPlaceholderText('Enter PAN CARD NUMBER'), {
      target: { value: 'ABCDE1234F' },
    })
    expect(payButton.disabled).toBe(false)

    fireEvent.click(payButton)

    await waitFor(() => {
      expect(onSubmitEntry).toHaveBeenCalledWith({
        amount: '1311.32',
        product: 'BBPS · Axis Bank Credit Card',
      })
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })
})
