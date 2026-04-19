import { forwardRef } from 'react'
import { Link } from 'react-router-dom'
import { useMagneticEffect } from '../hooks/useMagneticEffect'

const styles = {
  primary:
    'bg-moss text-cream border border-moss shadow-soft hover:text-cream',
  secondary:
    'bg-transparent text-moss border border-moss/20 hover:text-cream',
}

const MagneticButton = forwardRef(function MagneticButton(
  {
    children,
    className = '',
    variant = 'primary',
    as = 'button',
    to,
    type = 'button',
    disabled = false,
    ...props
  },
  forwardedRef,
) {
  const magneticRef = useMagneticEffect()
  const Component = as === 'link' ? Link : 'button'

  const sharedProps = {
    className: `group magnetic-button relative inline-flex items-center justify-center overflow-hidden rounded-full px-6 py-3 text-sm font-semibold tracking-[-0.02em] transition-all duration-500 ease-flourish ${styles[variant]} ${disabled ? 'cursor-not-allowed opacity-40' : ''} ${className}`,
    ref: (node) => {
      magneticRef.current = node
      if (typeof forwardedRef === 'function') {
        forwardedRef(node)
      } else if (forwardedRef) {
        forwardedRef.current = node
      }
    },
    ...(as === 'link' ? { to } : { type, disabled }),
    ...props,
  }

  return (
    <Component {...sharedProps}>
      <span
        className={`absolute inset-0 transition-transform duration-500 ease-flourish ${
          variant === 'primary'
            ? 'bg-charcoal translate-y-full group-hover:translate-y-0'
            : 'bg-moss translate-x-[-101%] group-hover:translate-x-0'
        }`}
      />
      <span className="relative z-10">{children}</span>
    </Component>
  )
})

export default MagneticButton
