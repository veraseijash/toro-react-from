export const IMAGES_BASE_URL = 'http://localhost:3000/images';

export const MENU_ITEMS = [
  { to: '/', label: 'Inicio', icon: 'ico-home6', permission: '', end: true },
  {
    id: 'routine',
    label: 'Rutina diaria',
    icon: 'ico-users3',
    children: [
      {
        to: '/routine/admission',
        label: 'Admisión de paciente',
        permission: 'routine-admission',
        collapseOnClick: true,
      },
      {
        to: '/routine/worksheet',
        label: 'Hoja de trabajo',
        permission: '',
        collapseOnClick: true,
      },
      {
        to: '/routine/approve',
        label: 'Aprobar resultados',
        permission: 'routine-approve',
        collapseOnClick: true,
      },
      {
        to: '/routine/sendemail',
        label: 'Entrega resultados por email',
        permission: 'send-email',
        collapseOnClick: true,
      },
      {
        to: '/routine/special-tests',
        label: 'Pruebas especiales',
        permission: 'special-tests',
        collapseOnClick: true,
      },   
    ],
  },
  {
    to: '/historia',
    label: 'Historia',
    icon: 'ico-clipboard-clock',
    permission: 'history',
    collapseOnClick: true,
  },
  {
    id: 'cuenta',
    label: 'Mi cuenta',
    icon: 'ico-user4',
    children: [
      { to: '/login', label: 'Iniciar sesión', permission: '' },
      { to: '/content', label: 'Mi contenido', permission: '' },
    ],
  },
  {
    id: 'flow',
    label: 'Movimientos',
    icon: 'ico-file-text-o',
    children: [
      {
        to: '/flow/cash',
        label: 'Cierre de caja',
        permission: 'flow-cash',
        collapseOnClick: true,
      },
      {
        to: '/flow/consultation',
        label: 'Consulta de movimientos',
        permission: 'flow-consultation',
        collapseOnClick: true,
      },
    ]
  },
  {
    id: 'setting',
    label: 'Configuración',
    icon: 'ico-equalizer',
    children: [
      {
        to: '/configuracion/examenes',
        label: 'Lista de exámenes',
        permission: 'setting-exams',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/ordenar',
        label: 'Ordenar exámenes',
        permission: 'order-exams',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/routines',
        label: 'Rutinas de exámenes',
        permission: 'routines-exams',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/antibiotics',
        label: 'Lista de antibióticos',
        permission: 'antibiotics-exams',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/germs',
        label: 'Lista de gérmenes',
        permission: 'germs-exams',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/parasiticforms',
        label: 'Lista de forma parasitaria',
        permission: 'parasiticforms-exams',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/group-worksheet',
        label: 'Grupos hoja de trabajo',
        permission: 'group-worksheet',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/special-tests',
        label: 'Pruebas especiales',
        permission: 'special-tests',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/payment-methods',
        label: 'Forma de pagos',
        permission: 'payment-methods',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/registered-users',
        label: 'Usuarios registrados',
        permission: 'registered-users',
        collapseOnClick: true,
      },
      {
        to: '/configuracion/laboratory',
        label: 'Laboratorio',
        permission: 'laboratory',
        collapseOnClick: true,
      },
    ],
  },
];

export function applyTestFomat() {
  return `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>PRUEBAS ESPECIALES</title>
  </head>
  <body>
    <div style="width: 90%; background-color:white; font-family: 'Lucida Sans', 'Lucida Sans Regular', 'Lucida Grande', 'Lucida Sans Unicode', Geneva, Verdana, sans-serif; font-size: 12px; margin: 20px auto 20px auto;">
      <div style="display: flex; justify-content: space-between;">
        <div style="width: 100%; display: flex;">
          <div style="width: 100px">
            <img src="[src_image]" style="max-width: 100%; max-height: 100px;" />
          </div>
          <div style="margin-left: 10px">
            <div style="font-size: 14px; font-weight: 700;">[business_name]</div>
            <div style="font-weight: 700;">RIF: [rif_lab]</div>
            <div style="font-size: 10px; margin-top: 5px">[address_lab]</div>
            <div style="font-size: 10px;">Teléfonos: [phone_1], [phone_2] Email: [email]</div>
          </div>
        </div>
      </div>
      <div style="font-weight: 700; font-size: 14px; text-align: center; margin: 20px 0">PRUEBAS ESPECIALES</div>
      <div style="width: 100%; border: 2px solid black; border-radius: 4px; margin-bottom: 10px;">
        <div style="display: flex">
          <div style="width: 70%; padding: 5px 10px;">
            Laboratorio de referencia:&nbsp;[laboratory-name]
          </div>
        </div>
        <div style="border-top: 1px solid black; padding: 5px 10px;">Dirección:&nbsp;[address]</div>
        <div style="display: flex; border-top: 1px solid black;">
          <div style="width: 50%; padding: 5px 10px;">Teléfonos:&nbsp;[special-phone-1],&nbsp;[special-phone-2]</div>
          <div style="width: 50%; border-left: 1px solid black; padding: 5px 10px;">correo:&nbsp;[special-email]</div>
        </div>
      </div>
      <div style="width: 100%; border: 2px solid black; border-radius: 4px; margin-bottom: 10px;">
        <div style="display: flex;">
          <div style="width: 50%; padding: 5px 10px;">Período desde:&nbsp;[firstDate]</div>
          <div style="width: 50%; border-left: 1px solid black; padding: 5px 10px;">hasta:&nbsp;[lastDate]</div>
        </div>
      </div>
      [place-patients]
    </div>
  </body>
</html>`;
}

export function patientTestFormat() {
  return `<div style="width: 100%; border: 2px solid black; border-radius: 4px; margin-bottom: 10px;">
  <div style="display: flex;">
    <div style="width: 25%; padding: 5px 10px;">Ingreso:&nbsp;[patient-date]</div>
    <div style="width: 25%; border-left: 1px solid black; padding: 5px 10px;">Secuencia:&nbsp;[patient_position]</div>
    <div style="width: 50%; border-left: 1px solid black; padding: 5px 10px;">Paciente:&nbsp;[patient-name]</div>
  </div>
  <div style="display: flex; border-top: 1px solid black;">
    <div style="width: 20%; padding: 5px 10px;">CI:&nbsp;[patient-ci]</div>
    <div style="width: 15%; border-left: 1px solid black; padding: 5px 10px;">Edad:&nbsp;[patient-age]</div>
    <div style="width: 15%; border-left: 1px solid black; padding: 5px 10px;">Sexo:&nbsp;[patient-sex]</div>
    <div style="width: 50%; border-left: 1px solid black; padding: 5px 10px;">Muestra:&nbsp;[sample_type]</div>
  </div>
  <div style="display: flex; border-top: 1px solid black;">
    <div style="width: 100%; padding: 5px 10px;">Observación:&nbsp;[patient-observation]</div>
  </div>
  <div style="display: flex; border-top: 1px solid black;">
    <div style="width: 100%; padding: 5px 10px;">Exámenes a realizar:&nbsp;<div style="display: flex; flex-direction: column;">[patient-exams]</div></div>
  </div>
</div>`;
}

