"use client"

import { Button } from '@/components/ui/button'
import { Phone } from 'lucide-react'
import Link from 'next/link'
import React from 'react'

interface CallCustomerProps {
  phone: string;
  customerName?: string;
}

const CallCustomer = ({ phone, customerName }: CallCustomerProps) => {
  // Clean phone number (remove spaces, dashes, etc.)
  const cleanPhone = phone ? phone.replace(/[\s-()]/g, '') : '';

  return (
    <Button 
      asChild
      variant="outline" 
      className="w-full justify-start border-none"
    >
      <Link href={`tel:${cleanPhone}`}>
        <Phone className="h-4 w-4 mr-2" />
        Call Customer
      </Link>
    </Button>
  )
}

export default CallCustomer