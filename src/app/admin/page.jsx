import { protectPage } from "@/lib/access";
import React from 'react'
import Dashboard from './Dashboard'

const page = async () => {
  await protectPage(true);
  return (
    <>
    <Dashboard />
    </>
  )
}

export default page
