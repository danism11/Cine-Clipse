import { protectPage } from "@/lib/access";
import React from 'react'
import Create from './Create'

const page = async () => {
  await protectPage(true);
  return (
    <>
    <Create />
    </>
  )
}

export default page
