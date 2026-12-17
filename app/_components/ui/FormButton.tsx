import React from 'react'

import type { FormButtonProps } from "@/types/ui";
export type { FormButtonProps };

const FormButton = ({
  text,
  loadingComponent,
  onClick,
  isLoading = false,
  isDisabled = false,
  props,
  className = "",
}: FormButtonProps) => {

  return (
    <button  {...props} onClick={onClick} disabled={isDisabled || isLoading} className="bg-blue-500 text-white p-2 rounded-md">
        {
            isLoading && loadingComponent ? loadingComponent : text
        }
    </button>
  )
}

export default FormButton