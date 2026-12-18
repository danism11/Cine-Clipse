import { protectPage } from "@/lib/access";
import React from 'react'
import Edit from './Edit'

const page = async ({params}) => {
  await protectPage(true);
  return (
    <>
    <Edit params={params} />
    </>
  )
}

export default page
