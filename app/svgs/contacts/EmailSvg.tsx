import { defHeight, defWidth, SvgProps } from '@/app/@types/svg/svg.props';
import React from 'react'

const EmailSvg = (svgProps:SvgProps) => {
  return (
    <svg {...svgProps} xmlns="http://www.w3.org/2000/svg" width={svgProps.width || defWidth} height={svgProps.height || defHeight} viewBox="0 0 15 14" fill="none">
    <path d="M2.04089 1.75H12.5371C12.7004 1.75 12.8384 1.80639 12.9512 1.91917C13.0639 2.03194 13.1203 2.17 13.1203 2.33333V11.6667C13.1203 11.83 13.0639 11.9681 12.9512 12.0808C12.8384 12.1936 12.7004 12.25 12.5371 12.25H2.04089C1.87761 12.25 1.73961 12.1936 1.62687 12.0808C1.51413 11.9681 1.45776 11.83 1.45776 11.6667V2.33333C1.45776 2.17 1.51413 2.03194 1.62687 1.91917C1.73961 1.80639 1.87761 1.75 2.04089 1.75ZM11.954 4.22333L7.33566 8.365L2.62401 4.21167V11.0833H11.954V4.22333ZM2.92724 2.91667L7.324 6.80167L11.6625 2.91667H2.92724Z" fill="#F2B51D"/>
  </svg>
  )
}

export default EmailSvg